import { Router } from "express";
import { db } from "@workspace/db";
import { collegeRecordsTable } from "@workspace/db";
import { eq, and, ilike, or, sql, asc } from "drizzle-orm";
import { requireAdmin } from "../middlewares/requireAdmin.js";

const router = Router();

// All admin routes require admin session
router.use(requireAdmin);

// GET /api/admin/records — paginated records with full filter support
router.get("/admin/records", async (req, res) => {
  const { search, round, branch, category, limit = "50", offset = "0" } = req.query as Record<string, string>;

  const conditions = [];
  if (round && round !== "all") conditions.push(eq(collegeRecordsTable.roundType, round));
  if (branch && branch !== "all") conditions.push(ilike(collegeRecordsTable.branch, `%${branch}%`));
  if (category) conditions.push(
    or(ilike(collegeRecordsTable.allottedCategory, `%${category}%`), ilike(collegeRecordsTable.eligibleCategory, `%${category}%`))!
  );
  if (search) {
    const q = `%${search}%`;
    conditions.push(or(ilike(collegeRecordsTable.instituteName, q), ilike(collegeRecordsTable.branch, q))!);
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const pageLimit = Math.min(parseInt(limit) || 50, 200);
  const pageOffset = parseInt(offset) || 0;

  const [records, totalRes] = await Promise.all([
    db.select().from(collegeRecordsTable).where(where).limit(pageLimit).offset(pageOffset).orderBy(asc(collegeRecordsTable.id)),
    db.select({ count: sql<number>`cast(count(*) as int)` }).from(collegeRecordsTable).where(where),
  ]);

  res.json({ records, total: totalRes[0]?.count ?? 0, offset: pageOffset, limit: pageLimit });
});

// DELETE /api/admin/records/:id — delete a single record
router.delete("/admin/records/:id", async (req, res) => {
  const id = parseInt(req.params["id"] ?? "0");
  if (!id) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(collegeRecordsTable).where(eq(collegeRecordsTable.id, id));
  res.json({ success: true, id });
});

// DELETE /api/admin/records/round/:roundType — delete all records for a round
router.delete("/admin/records/round/:roundType", async (req, res) => {
  const round = req.params["roundType"] ?? "";
  const valid = ["first_round", "upgrade_round", "second_round"];
  if (!valid.includes(round)) { res.status(400).json({ error: "Invalid round" }); return; }

  const result = await db.delete(collegeRecordsTable).where(eq(collegeRecordsTable.roundType, round));
  res.json({ success: true, round, deleted: result.rowCount ?? 0 });
});

// GET /api/admin/analytics — detailed analytics for dashboard cards
router.get("/admin/analytics", async (_req, res) => {
  const [total, roundCounts, topBranches, topInstitutes] = await Promise.all([
    db.select({ count: sql<number>`cast(count(*) as int)` }).from(collegeRecordsTable),
    db.select({ roundType: collegeRecordsTable.roundType, count: sql<number>`cast(count(*) as int)` })
      .from(collegeRecordsTable).groupBy(collegeRecordsTable.roundType),
    db.select({ branch: collegeRecordsTable.branch, count: sql<number>`cast(count(*) as int)` })
      .from(collegeRecordsTable).groupBy(collegeRecordsTable.branch).orderBy(sql`count(*) desc`).limit(10),
    db.select({ name: collegeRecordsTable.instituteName, count: sql<number>`cast(count(*) as int)` })
      .from(collegeRecordsTable).groupBy(collegeRecordsTable.instituteName).orderBy(sql`count(*) desc`).limit(10),
  ]);

  const roundMap: Record<string, number> = {};
  for (const r of roundCounts) roundMap[r.roundType] = r.count;

  res.json({
    totalRecords: total[0]?.count ?? 0,
    firstRoundCount: roundMap["first_round"] ?? 0,
    upgradeRoundCount: roundMap["upgrade_round"] ?? 0,
    secondRoundCount: roundMap["second_round"] ?? 0,
    topBranches,
    topInstitutes,
  });
});

export default router;
