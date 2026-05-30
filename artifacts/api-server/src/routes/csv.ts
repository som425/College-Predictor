import { Router } from "express";
import multer from "multer";
import { db } from "@workspace/db";
import { collegeRecordsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { parseCsvBuffer } from "../lib/csvParser.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";
import type { RoundKey } from "../lib/csvStore.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const VALID_ROUNDS: RoundKey[] = ["first_round", "upgrade_round", "second_round"];
const ROUND_LABELS: Record<RoundKey, string> = {
  first_round: "First Round",
  upgrade_round: "Upgrade Round",
  second_round: "Second Round",
};

// POST /api/csv/upload — admin only, ADDITIVE (does not delete existing records)
router.post("/csv/upload", requireAdmin, upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ success: false, message: "No file uploaded", recordCount: 0 });
    return;
  }

  const round = (req.query["round"] ?? req.body?.round ?? "first_round") as RoundKey;
  if (!VALID_ROUNDS.includes(round)) {
    res.status(400).json({ success: false, message: `Invalid round. Use: ${VALID_ROUNDS.join(", ")}`, recordCount: 0 });
    return;
  }

  try {
    const parsed = await parseCsvBuffer(req.file.buffer);
    if (parsed.length === 0) {
      res.status(400).json({ success: false, message: "No valid records found in CSV.", recordCount: 0 });
      return;
    }

    // INSERT all records — ADDITIVE, never deletes existing data
    const rows = parsed.map((r) => ({
      instituteName: r.instituteName,
      instituteType: r.instituteType || "private",
      fw: r.fw || "N",
      branch: r.branch,
      openingRank: r.openingRank || 0,
      closingRank: r.closingRank,
      allottedCategory: r.allottedCategory,
      eligibleCategory: r.eligibleCategory || r.allottedCategory,
      domicile: r.domicile || "",
      totalAllotted: r.totalAllotted ?? null,
      roundType: round,
      sourceFile: req.file!.originalname,
    }));

    // Insert in batches of 500
    for (let i = 0; i < rows.length; i += 500) {
      await db.insert(collegeRecordsTable).values(rows.slice(i, i + 500));
    }

    // Return count for this round
    const roundCount = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(collegeRecordsTable)
      .where(eq(collegeRecordsTable.roundType, round));

    const preview = rows.slice(0, 5).map((r) => ({ ...r, id: 0, createdAt: new Date() }));

    res.json({
      success: true,
      recordCount: parsed.length,
      message: `Added ${parsed.length} records to ${ROUND_LABELS[round]}. Total for this round: ${roundCount[0]?.count ?? 0}`,
      preview,
    });
  } catch (err) {
    req.log.error({ err }, "CSV upload error");
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: `Error: ${msg}`, recordCount: 0 });
  }
});

// GET /api/csv/status — per-round counts from DB
router.get("/csv/status", async (req, res) => {
  const round = (req.query["round"] ?? "first_round") as RoundKey;
  if (!VALID_ROUNDS.includes(round)) {
    res.status(400).json({ error: "Invalid round" });
    return;
  }

  const result = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(collegeRecordsTable)
    .where(eq(collegeRecordsTable.roundType, round));

  const count = result[0]?.count ?? 0;
  res.json({ loaded: count > 0, recordCount: count, fileName: null, uploadedAt: null });
});

// GET /api/csv/status/all — all rounds status from DB
router.get("/csv/status/all", async (_req, res) => {
  const results = await Promise.all(
    VALID_ROUNDS.map(async (r) => {
      const q = await db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(collegeRecordsTable)
        .where(eq(collegeRecordsTable.roundType, r));
      return { round: r, label: ROUND_LABELS[r], recordCount: q[0]?.count ?? 0 };
    })
  );

  const total = results.reduce((s, r) => s + r.recordCount, 0);
  const status: Record<string, unknown> = { totalRecords: total };
  for (const r of results) {
    status[r.round] = { loaded: r.recordCount > 0, recordCount: r.recordCount, label: r.label };
  }
  res.json(status);
});

export default router;
