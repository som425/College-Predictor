import { Router } from "express";
import multer from "multer";
import { Readable } from "stream";
import csv from "csv-parser";
import { setRecords, getStatus, type CollegeRecord } from "../lib/csvStore.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// POST /api/csv/upload — parse and store CSV in memory
router.post("/csv/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ success: false, message: "No file uploaded", recordCount: 0 });
    return;
  }

  const records: CollegeRecord[] = [];
  const readable = Readable.from(req.file.buffer);

  readable
    .pipe(csv())
    .on("data", (row: Record<string, string>) => {
      // Support both the user's CSV format and a simplified format
      const instituteName = row["Institute_Name"] ?? row["College"] ?? row["institute_name"] ?? "";
      if (!instituteName) return;

      const record: CollegeRecord = {
        sNo: parseInt(row["S_No"] ?? row["s_no"] ?? "0") || null,
        instituteName,
        instituteType: row["Institute_Type"] ?? row["institute_type"] ?? row["Type"] ?? "private",
        fw: row["FW"] ?? row["fw"] ?? "N",
        branch: row["Branch"] ?? row["branch"] ?? "",
        openingRank: parseInt(row["Opening_Rank"] ?? row["opening_rank"] ?? row["OpeningRank"] ?? "0") || 0,
        closingRank: parseInt(row["Closing_Rank"] ?? row["closing_rank"] ?? row["ClosingRank"] ?? row["ClosingRank"] ?? "0") || 0,
        eligibleCategory: row["Eligible_Category"] ?? row["eligible_category"] ?? row["Category"] ?? "UR/X/M",
        allottedCategory: row["Allotted_Category"] ?? row["allotted_category"] ?? row["AllottedCategory"] ?? "UR/X/OP",
        totalAllotted: parseInt(row["Total_Allotted"] ?? row["total_allotted"] ?? "0") || null,
      };

      if (record.closingRank > 0) {
        records.push(record);
      }
    })
    .on("end", () => {
      setRecords(records, req.file!.originalname);
      const preview = records.slice(0, 10);
      res.json({
        success: true,
        recordCount: records.length,
        message: `Successfully parsed ${records.length} records from ${req.file!.originalname}`,
        preview,
      });
    })
    .on("error", (err: Error) => {
      req.log.error({ err }, "CSV parse error");
      res.status(400).json({ success: false, message: `Parse error: ${err.message}`, recordCount: 0 });
    });
});

// GET /api/csv/status
router.get("/csv/status", (_req, res) => {
  res.json(getStatus());
});

export default router;
