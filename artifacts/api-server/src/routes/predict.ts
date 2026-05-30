import { Router } from "express";
import { db } from "@workspace/db";
import { collegeRecordsTable } from "@workspace/db";
import { eq, and, lte, gte, ilike, or } from "drizzle-orm";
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

function calculateConfidence(rank: number, closingRank: number): { confidence: number; tier: string } {
  const ratio = rank / closingRank;
  if (ratio <= 0.7) return { confidence: Math.min(99, Math.round(90 + (0.7 - ratio) * 30)), tier: "safe" };
  if (ratio <= 0.9) return { confidence: Math.round(75 + ((0.9 - ratio) / 0.2) * 15), tier: "safe" };
  if (ratio <= 1.0) return { confidence: Math.round(50 + ((1.0 - ratio) / 0.1) * 25), tier: "moderate" };
  if (ratio <= 1.15) return { confidence: Math.round(20 + ((1.15 - ratio) / 0.15) * 30), tier: "dream" };
  if (ratio <= 1.3) return { confidence: Math.round(5 + ((1.3 - ratio) / 0.15) * 15), tier: "dream" };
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

  // Build DB conditions
  const conditions = [
    eq(collegeRecordsTable.roundType, round),
    lte(collegeRecordsTable.openingRank, rank),        // rank >= openingRank (lower bound check)
    gte(collegeRecordsTable.closingRank, Math.floor(rank * 0.7)), // don't filter out near-miss
  ];

  // Optional institute type filter
  if (body.instituteType && body.instituteType !== "all" && body.instituteType.trim()) {
    conditions.push(ilike(collegeRecordsTable.instituteType, `%${body.instituteType}%`));
  }

  // Optional branch filter
  if (body.preferredBranch && body.preferredBranch !== "all" && body.preferredBranch.trim()) {
    conditions.push(ilike(collegeRecordsTable.branch, `%${body.preferredBranch}%`));
  }

  const allRecords = await db
    .select()
    .from(collegeRecordsTable)
    .where(and(...conditions))
    .limit(2000);

  // Apply category+gender matching and rank range filtering in memory
  const filtered = allRecords.filter((r) => {
    if (rank > r.closingRank * 1.3) return false;
    const csvRecord = {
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
    };
    return categoryMatchesStudent(csvRecord, body.category, body.gender);
  });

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

  const safe = results.filter((r) => r.tier === "safe").sort((a, b) => b.confidence - a.confidence).slice(0, 50);
  const moderate = results.filter((r) => r.tier === "moderate").sort((a, b) => b.confidence - a.confidence).slice(0, 50);
  const dream = results.filter((r) => r.tier === "dream").sort((a, b) => b.confidence - a.confidence).slice(0, 50);

  res.json({ safe, moderate, dream, totalMatches: safe.length + moderate.length + dream.length, rank, category: body.category, round });
});

export default router;
