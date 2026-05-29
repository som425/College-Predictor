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

// Check if a CSV eligible category row applies to a student's category + gender
// CSV eligible category format: CATEGORY/STATE/GENDER (e.g. OBC/X/M, UR/X/F, EWS/X/M)
// "X" in state position means any state; gender is M or F
function categoryMatches(eligibleCategory: string, studentCategory: string, studentGender: string): boolean {
  const parts = eligibleCategory.toUpperCase().split("/");
  if (parts.length < 3) return false;

  const csvCat = parts[0]; // e.g. OBC, UR, EWS, SC, ST
  const csvGender = parts[2]; // M or F

  const sCat = studentCategory.toUpperCase();
  const sGen = studentGender.toUpperCase() === "F" ? "F" : "M";

  // Category must match exactly (UR students only get UR seats, OBC students get OBC seats)
  if (csvCat !== sCat) return false;

  // Gender must match — CSV gender M or F must equal student gender
  if (csvGender !== sGen) return false;

  return true;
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

  // Filter records to those where the student's rank <= closing rank
  // and category + gender matches the CSV eligible category
  let filtered = allRecords.filter((r) => {
    // Rank must be within range (can get in, up to 30% above cutoff for "dream")
    if (rank > r.closingRank * 1.3) return false;

    // Category + gender must match the CSV eligible category format
    if (!categoryMatches(r.eligibleCategory, body.category, body.gender)) return false;

    // Optional branch filter
    if (body.preferredBranch && body.preferredBranch.trim()) {
      if (!r.branch.toUpperCase().includes(body.preferredBranch.toUpperCase())) {
        return false;
      }
    }

    // Optional FW filter
    if (body.fw && body.fw === "Y") {
      if (r.fw !== "Y") return false;
    }

    // Optional institute type filter — "all" means no filter
    if (body.instituteType && body.instituteType.trim() && body.instituteType !== "all") {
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
