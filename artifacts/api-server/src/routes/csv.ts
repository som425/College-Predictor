import { Router } from "express";
import multer from "multer";
import { setRecords, getAllStatus, getStatus, type RoundKey } from "../lib/csvStore.js";
import { parseCsvBuffer } from "../lib/csvParser.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const VALID_ROUNDS: RoundKey[] = ["first_round", "upgrade_round", "second_round"];

// POST /api/csv/upload?round=first_round|upgrade_round|second_round
router.post("/csv/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ success: false, message: "No file uploaded", recordCount: 0 });
    return;
  }

  const round = (req.query["round"] ?? req.body?.round ?? "first_round") as RoundKey;

  if (!VALID_ROUNDS.includes(round)) {
    res.status(400).json({
      success: false,
      message: `Invalid round. Must be one of: ${VALID_ROUNDS.join(", ")}`,
      recordCount: 0,
    });
    return;
  }

  try {
    const records = await parseCsvBuffer(req.file.buffer);

    if (records.length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid records found. Check that your CSV has the correct column headers.",
        recordCount: 0,
      });
      return;
    }

    setRecords(round, records, req.file.originalname);
    const preview = records.slice(0, 10);

    res.json({
      success: true,
      recordCount: records.length,
      message: `Loaded ${records.length} records from ${req.file.originalname}`,
      preview,
    });
  } catch (err) {
    req.log.error({ err }, "CSV parse error");
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(400).json({ success: false, message: `Parse error: ${msg}`, recordCount: 0 });
  }
});

// GET /api/csv/status — single round status (defaults to first_round for backwards compat)
router.get("/csv/status", (req, res) => {
  const round = (req.query["round"] ?? "first_round") as RoundKey;
  if (!VALID_ROUNDS.includes(round)) {
    res.status(400).json({ error: "Invalid round" });
    return;
  }
  res.json(getStatus(round));
});

// GET /api/csv/status/all — status of all 3 rounds at once
router.get("/csv/status/all", (_req, res) => {
  res.json(getAllStatus());
});

export default router;
