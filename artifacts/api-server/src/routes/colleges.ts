import { Router } from "express";
import { getRecords, getAllRecords, getAllStatus, type RoundKey } from "../lib/csvStore.js";

const router = Router();

const VALID_ROUNDS: RoundKey[] = ["first_round", "upgrade_round", "second_round"];

function getRecordsForRound(round?: string) {
  if (round && VALID_ROUNDS.includes(round as RoundKey)) {
    return getRecords(round as RoundKey);
  }
  return getAllRecords();
}

// GET /api/colleges — list records with optional filtering
router.get("/colleges", (req, res) => {
  const { branch, category, instituteType, search, limit = "100", offset = "0", round } = req.query as Record<string, string>;

  let records = getRecordsForRound(round);

  if (branch) {
    records = records.filter((r) => r.branch.toUpperCase().includes(branch.toUpperCase()));
  }

  if (category) {
    const cat = category.toUpperCase();
    records = records.filter((r) => {
      const ac = r.allottedCategory.toUpperCase();
      const ec = r.eligibleCategory.toUpperCase();
      return ac.includes(cat) || ec.includes(cat);
    });
  }

  if (instituteType && instituteType !== "all") {
    records = records.filter((r) => r.instituteType.toLowerCase().includes(instituteType.toLowerCase()));
  }

  if (search) {
    const q = search.toLowerCase();
    records = records.filter(
      (r) =>
        r.instituteName.toLowerCase().includes(q) ||
        r.branch.toLowerCase().includes(q) ||
        r.allottedCategory.toLowerCase().includes(q)
    );
  }

  const total = records.length;
  const pageOffset = parseInt(offset) || 0;
  const pageLimit = Math.min(parseInt(limit) || 100, 500);
  const pageRecords = records.slice(pageOffset, pageOffset + pageLimit);

  res.json({ records: pageRecords, total, offset: pageOffset, limit: pageLimit });
});

// GET /api/colleges/filters — unique branches, categories, institute types
router.get("/colleges/filters", (req, res) => {
  const { round } = req.query as Record<string, string>;
  const records = getRecordsForRound(round);

  const branches = [...new Set(records.map((r) => r.branch))].filter(Boolean).sort();
  const categories = [...new Set(records.map((r) => r.allottedCategory || r.eligibleCategory))].filter(Boolean).sort();
  const instituteTypes = [...new Set(records.map((r) => r.instituteType))].filter(Boolean).sort();

  res.json({ branches, categories, instituteTypes });
});

// GET /api/stats — dataset overview statistics
router.get("/stats", (req, res) => {
  const { round } = req.query as Record<string, string>;
  const records = getRecordsForRound(round);
  const allStatus = getAllStatus();

  const uniqueInstitutes = new Set(records.map((r) => r.instituteName)).size;
  const uniqueBranches = new Set(records.map((r) => r.branch)).size;
  const uniqueCategories = new Set(records.map((r) => r.allottedCategory || r.eligibleCategory)).size;
  const privateColleges = records.filter((r) => r.instituteType?.toLowerCase().includes("private")).length;
  const govtColleges = records.filter((r) =>
    r.instituteType?.toLowerCase() === "govt" ||
    r.instituteType?.toLowerCase().includes("gov") ||
    r.instituteType?.toLowerCase().includes("nit") ||
    r.instituteType?.toLowerCase().includes("iit")
  ).length;

  res.json({
    totalRecords: records.length,
    uniqueInstitutes,
    uniqueBranches,
    uniqueCategories,
    privateColleges,
    govtColleges,
    isLoaded: records.length > 0,
    roundStatus: allStatus,
  });
});

export default router;
