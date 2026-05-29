import { Router } from "express";
import { getRecords, type RoundKey } from "../lib/csvStore.js";
import { categoryMatchesStudent } from "../lib/csvParser.js";

const router = Router();

interface PredictionInput {
  rank: number;
  category: string; // UR, OBC, SC, ST, EWS
  gender: string;   // M or F
  round: RoundKey;  // first_round | upgrade_round | second_round
  preferredBranch?: string | null;
  fw?: string | null;
  instituteType?: string | null;
}

// Calculate confidence and tier based on rank vs closing rank
function calculateConfidence(rank: number, closingRank: number): { confidence: number; tier: string } {
  const ratio = rank / closingRank;

  if (ratio <= 0.7) {
    const confidence = Math.min(99, Math.round(90 + (0.7 - ratio) * 30));
    return { confidence, tier: "safe" };
  } else if (ratio <= 0.9) {
    const confidence = Math.round(75 + ((0.9 - ratio) / 0.2) * 15);
    return { confidence, tier: "safe" };
  } else if (ratio <= 1.0) {
    const confidence = Math.round(50 + ((1.0 - ratio) / 0.1) * 25);
    return { confidence, tier: "moderate" };
  } else if (ratio <= 1.15) {
    const confidence = Math.round(20 + ((1.15 - ratio) / 0.15) * 30);
    return { confidence, tier: "dream" };
  } else if (ratio <= 1.3) {
    const confidence = Math.round(5 + ((1.3 - ratio) / 0.15) * 15);
    return { confidence, tier: "dream" };
  }

  return { confidence: 0, tier: "dream" };
}

// POST /api/predict
router.post("/predict", (req, res) => {
  const body = req.body as PredictionInput;

  if (!body.rank || !body.category || !body.gender) {
    res.status(400).json({ error: "rank, category, and gender are required" });
    return;
  }

  const rank = Number(body.rank);
  if (isNaN(rank) || rank <= 0) {
    res.status(400).json({ error: "Invalid rank value" });
    return;
  }

  // Default to first_round if no round specified
  const round: RoundKey = body.round ?? "first_round";
  const allRecords = getRecords(round);

  if (allRecords.length === 0) {
    res.json({
      safe: [], moderate: [], dream: [],
      totalMatches: 0, rank, category: body.category,
      round,
    });
    return;
  }

  // Filter records: rank within 30% of cutoff, category+gender matches
  const filtered = allRecords.filter((r) => {
    // Rank must be within range
    if (rank > r.closingRank * 1.3) return false;

    // Category + gender must match
    if (!categoryMatchesStudent(r, body.category, body.gender)) return false;

    // Optional branch filter
    if (body.preferredBranch && body.preferredBranch.trim()) {
      if (!r.branch.toUpperCase().includes(body.preferredBranch.toUpperCase())) {
        return false;
      }
    }

    // Optional institute type filter
    if (body.instituteType && body.instituteType.trim() && body.instituteType !== "all") {
      if (!r.instituteType.toLowerCase().includes(body.instituteType.toLowerCase())) {
        return false;
      }
    }

    return true;
  });

  // Calculate confidence and tier for each result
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

  res.json({
    safe, moderate, dream,
    totalMatches: safe.length + moderate.length + dream.length,
    rank,
    category: body.category,
    round,
  });
});

export default router;
