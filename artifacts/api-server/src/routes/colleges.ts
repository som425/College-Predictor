import { Router } from "express";
import { db } from "@workspace/db";
import { collegeRecordsTable } from "@workspace/db";
import { eq, and, ilike, or, sql, asc, desc } from "drizzle-orm";

const router = Router();

// GET /api/colleges — paginated list with filters
router.get("/colleges", async (req, res) => {
  const { branch, category, instituteType, search, limit = "100", offset = "0", round } = req.query as Record<string, string>;

  const conditions = [];
  if (round && round !== "all") conditions.push(eq(collegeRecordsTable.roundType, round));
  if (branch && branch !== "all") conditions.push(ilike(collegeRecordsTable.branch, `%${branch}%`));
  if (instituteType && instituteType !== "all") conditions.push(ilike(collegeRecordsTable.instituteType, `%${instituteType}%`));
  if (category) {
    conditions.push(
      or(
        ilike(collegeRecordsTable.allottedCategory, `%${category}%`),
        ilike(collegeRecordsTable.eligibleCategory, `%${category}%`)
      )!
    );
  }
  if (search) {
    const q = `%${search}%`;
    conditions.push(
      or(
        ilike(collegeRecordsTable.instituteName, q),
        ilike(collegeRecordsTable.branch, q),
        ilike(collegeRecordsTable.allottedCategory, q)
      )!
    );
  }

  const pageLimit = Math.min(parseInt(limit) || 100, 500);
  const pageOffset = parseInt(offset) || 0;

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [records, totalRes] = await Promise.all([
    db.select().from(collegeRecordsTable).where(where).limit(pageLimit).offset(pageOffset).orderBy(asc(collegeRecordsTable.closingRank)),
    db.select({ count: sql<number>`cast(count(*) as int)` }).from(collegeRecordsTable).where(where),
  ]);

  res.json({ records, total: totalRes[0]?.count ?? 0, offset: pageOffset, limit: pageLimit });
});

// GET /api/colleges/filters — unique branches, categories, institute types from DB
router.get("/colleges/filters", async (req, res) => {
  const { round } = req.query as Record<string, string>;
  const condition = round && round !== "all" ? eq(collegeRecordsTable.roundType, round) : undefined;

  const [branches, categories, types] = await Promise.all([
    db.selectDistinct({ val: collegeRecordsTable.branch }).from(collegeRecordsTable).where(condition).orderBy(asc(collegeRecordsTable.branch)),
    db.selectDistinct({ val: collegeRecordsTable.allottedCategory }).from(collegeRecordsTable).where(condition).orderBy(asc(collegeRecordsTable.allottedCategory)),
    db.selectDistinct({ val: collegeRecordsTable.instituteType }).from(collegeRecordsTable).where(condition).orderBy(asc(collegeRecordsTable.instituteType)),
  ]);

  res.json({
    branches: branches.map((r) => r.val).filter(Boolean),
    categories: categories.map((r) => r.val).filter(Boolean),
    instituteTypes: types.map((r) => r.val).filter(Boolean),
  });
});

// GET /api/stats — dataset overview from DB
router.get("/stats", async (req, res) => {
  const { round } = req.query as Record<string, string>;
  const condition = round && round !== "all" ? eq(collegeRecordsTable.roundType, round) : undefined;

  const [total, institutes, branches, cats, prvt, govt, roundCounts] = await Promise.all([
    db.select({ count: sql<number>`cast(count(*) as int)` }).from(collegeRecordsTable).where(condition),
    db.selectDistinct({ val: collegeRecordsTable.instituteName }).from(collegeRecordsTable).where(condition),
    db.selectDistinct({ val: collegeRecordsTable.branch }).from(collegeRecordsTable).where(condition),
    db.selectDistinct({ val: collegeRecordsTable.allottedCategory }).from(collegeRecordsTable).where(condition),
    db.select({ count: sql<number>`cast(count(*) as int)` }).from(collegeRecordsTable).where(
      and(condition, ilike(collegeRecordsTable.instituteType, "%private%"))
    ),
    db.select({ count: sql<number>`cast(count(*) as int)` }).from(collegeRecordsTable).where(
      and(condition, ilike(collegeRecordsTable.instituteType, "%govt%"))
    ),
    db.select({ roundType: collegeRecordsTable.roundType, count: sql<number>`cast(count(*) as int)` })
      .from(collegeRecordsTable)
      .groupBy(collegeRecordsTable.roundType),
  ]);

  const roundStatus: Record<string, number> = {};
  for (const r of roundCounts) roundStatus[r.roundType] = r.count;

  res.json({
    totalRecords: total[0]?.count ?? 0,
    uniqueInstitutes: institutes.length,
    uniqueBranches: branches.length,
    uniqueCategories: cats.length,
    privateColleges: prvt[0]?.count ?? 0,
    govtColleges: govt[0]?.count ?? 0,
    isLoaded: (total[0]?.count ?? 0) > 0,
    firstRoundCount: roundStatus["first_round"] ?? 0,
    upgradeRoundCount: roundStatus["upgrade_round"] ?? 0,
    secondRoundCount: roundStatus["second_round"] ?? 0,
  });
});

export default router;
