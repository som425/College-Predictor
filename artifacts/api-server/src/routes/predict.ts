import { Router } from "express";
import { db } from "@workspace/db";
import { collegeRecordsTable } from "@workspace/db";
import { eq, and, gte, ilike } from "drizzle-orm";
import { categoryMatchesStudent } from "../lib/csvParser.js";
import type { RoundKey } from "../lib/csvStore.js";

const router = Router();

interface PredictionInput {
  rank: number;
  category: string;
  gender: string;
  round: RoundKey;
  preferredBranch?: string | null;
  instituteType?: string | null;
}

/**
 * JEE rank logic (lower = better student):
 *   ratio = studentRank / closingRank
 *   ratio < 1  → student is BETTER than the cutoff → can get in (safe/moderate)
 *   ratio > 1  → student is WORSE than the cutoff  → risky (dream)
 *
 * Confidence tiers:
 *   ratio ≤ 0.7   → safe   90–99%
 *   ratio ≤ 0.9   → safe   75–90%
 *   ratio ≤ 1.0   → moderate 50–75%
 *   ratio ≤ 1.15  → dream  20–50%
 *   ratio ≤ 1.3   → dream   5–20%
 *   ratio > 1.3   → skip (beyond reach)
 */
function calculateConfidence(rank: number, closingRank: number): { confidence: number; tier: string } {
  const ratio = rank / closingRank;
  if (ratio <= 0.7)  return { confidence: Math.min(99, Math.round(90 + (0.7 - ratio) * 30)), tier: "safe" };
  if (ratio <= 0.9)  return { confidence: Math.round(75 + ((0.9 - ratio) / 0.2) * 15), tier: "safe" };
  if (ratio <= 1.0)  return { confidence: Math.round(50 + ((1.0 - ratio) / 0.1) * 25), tier: "moderate" };
  if (ratio <= 1.15) return { confidence: Math.round(20 + ((1.15 - ratio) / 0.15) * 30), tier: "dream" };
  if (ratio <= 1.3)  return { confidence: Math.round(5  + ((1.3  - ratio) / 0.15) * 15), tier: "dream" };
  return { confidence: 0, tier: "dream" };
}

// POST /api/predict
router.post("/predict", async (req, res) => {
  const body = req.body as PredictionInput;

  if (!body.rank || !body.category || !body.gender) {
    res.status(400).json({ error: "rank, category, and gender are required" });
    return;
  }

  const rank = Number(body.rank);
  if (isNaN(rank) || rank <= 0) {
    res.status(400).json({ error: "Invalid rank" });
    return;
  }

  const round: RoundKey = body.round ?? "first_round";

  /**
   * DB pre-filter:
   *   closingRank >= rank / 1.3  → keeps colleges within dream range
   *   (No upper cap — a college with closingRank = 1,000,000 is perfectly safe for a rank 5,000 student)
   */
  const minClosingRank = Math.floor(rank / 1.3);

  const conditions = [
    eq(collegeRecordsTable.roundType, round),
    gte(collegeRecordsTable.closingRank, minClosingRank),
  ];

  if (body.instituteType && body.instituteType !== "all" && body.instituteType.trim()) {
    conditions.push(ilike(collegeRecordsTable.instituteType, `%${body.instituteType}%`));
  }
  if (body.preferredBranch && body.preferredBranch !== "all" && body.preferredBranch.trim()) {
    conditions.push(ilike(collegeRecordsTable.branch, `%${body.preferredBranch}%`));
  }

  // Fetch ALL records — no artificial limit
  const allRecords = await db
    .select()
    .from(collegeRecordsTable)
    .where(and(...conditions));

  // In-memory: category+gender match + final ratio guard
  const filtered = allRecords.filter((r) => {
    const ratio = rank / r.closingRank;
    if (ratio > 1.3) return false; // beyond reach
    return categoryMatchesStudent(
      {
        allottedCategory: r.allottedCategory,
        eligibleCategory: r.eligibleCategory,
        instituteName: r.instituteName,
        instituteType: r.instituteType,
        fw: r.fw,
        branch: r.branch,
        openingRank: r.openingRank,
        closingRank: r.closingRank,
        domicile: r.domicile,
        totalAllotted: r.totalAllotted,
        sNo: null,
      },
      body.category,
      body.gender
    );
  });

  // Map to result shape
  const results = filtered.map((r) => {
    const { confidence, tier } = calculateConfidence(rank, r.closingRank);
    return {
      instituteName: r.instituteName,
      branch: r.branch,
      eligibleCategory: r.eligibleCategory || r.allottedCategory,
      allottedCategory: r.allottedCategory,
      closingRank: r.closingRank,
      openingRank: r.openingRank,
      instituteType: r.instituteType,
      confidence,
      tier,
      round,
    };
  });

  // Sort each tier by confidence desc, then by closingRank — return ALL, no slicing
  const safe = results
    .filter((r) => r.tier === "safe")
    .sort((a, b) => b.confidence - a.confidence || a.closingRank - b.closingRank);

  const moderate = results
    .filter((r) => r.tier === "moderate")
    .sort((a, b) => b.confidence - a.confidence || a.closingRank - b.closingRank);

  const dream = results
    .filter((r) => r.tier === "dream")
    .sort((a, b) => b.confidence - a.confidence || a.closingRank - b.closingRank);

  res.json({
    safe,
    moderate,
    dream,
    totalMatches: safe.length + moderate.length + dream.length,
    rank,
    category: body.category,
    round,
  });
});

export default router;
