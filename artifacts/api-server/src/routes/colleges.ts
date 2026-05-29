import { Router } from "express";
import { getRecords } from "../lib/csvStore.js";

const router = Router();

// GET /api/colleges — list all college records with optional filtering
router.get("/colleges", (req, res) => {
  const { branch, category, instituteType, search, limit = "100", offset = "0" } = req.query as Record<string, string>;

  let records = getRecords();

  if (branch) {
    records = records.filter((r) => r.branch.toUpperCase().includes(branch.toUpperCase()));
  }

  if (category) {
    records = records.filter((r) => r.eligibleCategory.toUpperCase().includes(category.toUpperCase()));
  }

  if (instituteType) {
    records = records.filter((r) => r.instituteType.toLowerCase().includes(instituteType.toLowerCase()));
  }

  if (search) {
    const q = search.toLowerCase();
    records = records.filter(
      (r) =>
        r.instituteName.toLowerCase().includes(q) ||
        r.branch.toLowerCase().includes(q) ||
        r.eligibleCategory.toLowerCase().includes(q)
    );
  }

  const total = records.length;
  const pageOffset = parseInt(offset) || 0;
  const pageLimit = Math.min(parseInt(limit) || 100, 500);

  const pageRecords = records.slice(pageOffset, pageOffset + pageLimit);

  res.json({ records: pageRecords, total, offset: pageOffset, limit: pageLimit });
});

// GET /api/colleges/filters — unique branches, categories, institute types
router.get("/colleges/filters", (_req, res) => {
  const records = getRecords();

  const branches = [...new Set(records.map((r) => r.branch))].filter(Boolean).sort();
  const categories = [...new Set(records.map((r) => r.eligibleCategory))].filter(Boolean).sort();
  const instituteTypes = [...new Set(records.map((r) => r.instituteType))].filter(Boolean).sort();

  res.json({ branches, categories, instituteTypes });
});

// GET /api/stats — dataset overview statistics
router.get("/stats", (_req, res) => {
  const records = getRecords();

  const uniqueInstitutes = new Set(records.map((r) => r.instituteName)).size;
  const uniqueBranches = new Set(records.map((r) => r.branch)).size;
  const uniqueCategories = new Set(records.map((r) => r.eligibleCategory)).size;
  const privateColleges = records.filter((r) => r.instituteType?.toLowerCase().includes("private")).length;
  const govtColleges = records.filter((r) =>
    r.instituteType?.toLowerCase().includes("gov") || r.instituteType?.toLowerCase().includes("nit") || r.instituteType?.toLowerCase().includes("iit")
  ).length;

  res.json({
    totalRecords: records.length,
    uniqueInstitutes,
    uniqueBranches,
    uniqueCategories,
    privateColleges,
    govtColleges,
    isLoaded: records.length > 0,
  });
});

export default router;
