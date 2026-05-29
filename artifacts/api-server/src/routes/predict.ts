import { Router } from "express";
import { getRecords } from "../lib/csvStore.js";

const router = Router();

interface PredictionInput {
  rank: number;
  category: string; // UR, OBC, SC, ST, EWS
  gender: string;   // M or F
  preferredBranch?: string | null;
  fw?: string | null;
  instituteType?: string | null;
}

// Map student category + gender to matching eligible category patterns
function buildCategoryPatterns(category: string, gender: string): string[] {
  const cat = category.toUpperCase();
  const gen = gender.toUpperCase() === "F" ? "F" : "M";

  const patterns: string[] = [];

  // Primary match: exact category + gender
  patterns.push(`${cat}/X/${gen}`);
  // Also check opposite gender (some seats are open)
  patterns.push(`${cat}/X/M`);
  patterns.push(`${cat}/X/F`);

  // UR students can compete for all categories
  if (cat === "UR") {
    patterns.push("OBC/X/M", "OBC/X/F", "EWS/X/M", "EWS/X/F");
  }

  return patterns;
}

// Calculate confidence and tier based on rank vs closing rank
function calculateConfidence(rank: number, closingRank: number): { confidence: number; tier: string } {
  const ratio = rank / closingRank;

  if (ratio <= 0.7) {
    // Rank much better than cutoff — very safe
    const confidence = Math.min(99, Math.round(90 + (0.7 - ratio) * 30));
    return { confidence, tier: "safe" };
  } else if (ratio <= 0.9) {
    // Rank comfortably within cutoff
    const confidence = Math.round(75 + ((0.9 - ratio) / 0.2) * 15);
    return { confidence, tier: "safe" };
  } else if (ratio <= 1.0) {
    // Rank near cutoff — moderate
    const confidence = Math.round(50 + ((1.0 - ratio) / 0.1) * 25);
    return { confidence, tier: "moderate" };
  } else if (ratio <= 1.15) {
    // Rank slightly above cutoff — dream
    const confidence = Math.round(20 + ((1.15 - ratio) / 0.15) * 30);
    return { confidence, tier: "dream" };
  } else if (ratio <= 1.3) {
    // Rank well above cutoff — low dream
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

  const allRecords = getRecords();

  if (allRecords.length === 0) {
    // Return empty results if no CSV loaded
    res.json({ safe: [], moderate: [], dream: [], totalMatches: 0, rank, category: body.category });
    return;
  }

  const categoryPatterns = buildCategoryPatterns(body.category, body.gender);

  // Filter records to those where the student's rank <= closing rank
  // and category matches
  let filtered = allRecords.filter((r) => {
    // Rank must be within range (can get in)
    if (rank > r.closingRank * 1.3) return false;

    // Category match — check if eligible category contains a pattern we care about
    const eligible = r.eligibleCategory.toUpperCase();
    const matchesCategory = categoryPatterns.some((pat) => eligible.includes(pat.split("/X/")[0]));
    if (!matchesCategory) return false;

    // Optional branch filter
    if (body.preferredBranch && body.preferredBranch.trim()) {
      if (!r.branch.toUpperCase().includes(body.preferredBranch.toUpperCase())) {
        return false;
      }
    }

    // Optional FW filter
    if (body.fw && body.fw !== "N") {
      if (r.fw !== "Y") return false;
    }

    // Optional institute type filter
    if (body.instituteType && body.instituteType.trim()) {
      if (!r.instituteType.toLowerCase().includes(body.instituteType.toLowerCase())) {
        return false;
      }
    }

    return true;
  });

  // Calculate confidence for each result
  const results = filtered.map((r) => {
    const { confidence, tier } = calculateConfidence(rank, r.closingRank);
    return {
      instituteName: r.instituteName,
      branch: r.branch,
      eligibleCategory: r.eligibleCategory,
      allottedCategory: r.allottedCategory,
      closingRank: r.closingRank,
      openingRank: r.openingRank,
      instituteType: r.instituteType,
      confidence,
      tier,
    };
  });

  // Sort each tier by confidence descending
  const safe = results
    .filter((r) => r.tier === "safe")
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 50);

  const moderate = results
    .filter((r) => r.tier === "moderate")
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 50);

  const dream = results
    .filter((r) => r.tier === "dream")
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 50);

  res.json({
    safe,
    moderate,
    dream,
    totalMatches: safe.length + moderate.length + dream.length,
    rank,
    category: body.category,
  });
});

export default router;
