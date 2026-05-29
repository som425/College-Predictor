// Shared CSV parsing logic supporting both old and new CSV formats
// New format: has 5 metadata rows before the actual column headers (INSTITUTE NAME, BRANCH, etc.)
// Old format: direct column headers like Institute_Name, Branch, etc.

import { Readable } from "stream";
import csv from "csv-parser";
import type { CollegeRecord } from "./csvStore.js";

// Detect and strip metadata header rows from the new DTE MP CSV format.
// The actual data header row contains "INSTITUTE NAME" or "S. No"
function extractDataBuffer(buffer: Buffer): Buffer {
  const content = buffer.toString("utf8");
  const lines = content.split(/\r?\n/);

  // Find the real header row (first row containing institute name or S. No)
  let headerLineIndex = 0;
  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const upper = lines[i].toUpperCase();
    if (upper.includes("INSTITUTE NAME") || upper.includes("S. NO")) {
      headerLineIndex = i;
      break;
    }
  }

  // Return from the header row onwards
  return Buffer.from(lines.slice(headerLineIndex).join("\n"), "utf8");
}

// Map a parsed CSV row to a CollegeRecord, handling both old and new column name formats
function rowToRecord(row: Record<string, string>): CollegeRecord | null {
  // Normalize keys — strip whitespace and handle quoted headers with newlines
  const r: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) {
    r[k.trim().replace(/\s+/g, " ").toUpperCase()] = (v ?? "").trim();
  }

  // Institute name — try multiple column name variants
  const instituteName =
    r["INSTITUTE NAME"] ??
    r["INSTITUTE_NAME"] ??
    r["COLLEGE"] ??
    "";

  if (!instituteName) return null;

  // Closing rank — must be present and positive
  const closingRankRaw =
    r["CLOSING RANK"] ??
    r["CLOSING_RANK"] ??
    r["CLOSINGRANK"] ??
    "0";

  const closingRank = parseInt(closingRankRaw.replace(/,/g, "")) || 0;
  if (closingRank <= 0) return null;

  // The primary category field — new CSVs use "ALLOTTED CATEGORY", old use "ELIGIBLE_CATEGORY"
  const allottedCategory =
    r["ALLOTTED CATEGORY"] ??
    r["ALLOTTED\nCATEGORY"] ??
    r["ALLOTTED_CATEGORY"] ??
    r["ALLOTTEDCATEGORY"] ??
    "";

  const eligibleCategory =
    r["ELIGIBLE_CATEGORY"] ??
    r["ELIGIBLE CATEGORY"] ??
    r["ELIGIBLECATEGORY"] ??
    allottedCategory; // fall back to allotted if eligible not present

  return {
    sNo: parseInt(r["S. NO."] ?? r["S. NO"] ?? r["S_NO"] ?? r["SNO"] ?? "0") || null,
    instituteName,
    instituteType: r["INSTITUTE TYPE"] ?? r["INSTITUTE_TYPE"] ?? r["TYPE"] ?? "private",
    fw: r["FW"] ?? "N",
    branch: r["BRANCH"] ?? r["BRANCH NAME"] ?? "",
    openingRank: parseInt((r["OPENING RANK"] ?? r["OPENING_RANK"] ?? "0").replace(/,/g, "")) || 0,
    closingRank,
    allottedCategory,
    eligibleCategory,
    domicile: r["DOMICILE"] ?? "",
    totalAllotted: parseInt(r["TOTAL ALLOTTED"] ?? r["TOTAL_ALLOTTED"] ?? "0") || null,
  };
}

// Parse a CSV buffer into CollegeRecord array
// Returns a promise resolving to the parsed records
export function parseCsvBuffer(buffer: Buffer): Promise<CollegeRecord[]> {
  return new Promise((resolve, reject) => {
    const records: CollegeRecord[] = [];
    const dataBuffer = extractDataBuffer(buffer);
    const readable = Readable.from(dataBuffer);

    readable
      .pipe(csv())
      .on("data", (row: Record<string, string>) => {
        const record = rowToRecord(row);
        if (record) records.push(record);
      })
      .on("end", () => resolve(records))
      .on("error", (err: Error) => reject(err));
  });
}

// Determine the student's category from CSV allottedCategory field
// Returns the base category prefix: UR, OBC, SC, ST, EWS, or null for special categories
export function extractBaseCategory(allottedCategory: string): string | null {
  const cat = allottedCategory.toUpperCase().trim();
  if (!cat) return null;
  if (cat === "EWS" || cat.startsWith("EWS/")) return "EWS";
  if (cat.startsWith("UR/")) return "UR";
  if (cat.startsWith("OBC/")) return "OBC";
  if (cat.startsWith("SC/")) return "SC";
  if (cat.startsWith("ST/")) return "ST";
  // FW/OP = Freedom Fighter / Open — skip
  return null;
}

// Check whether a CSV record's category matches a student's category and gender
export function categoryMatchesStudent(
  record: CollegeRecord,
  studentCategory: string,
  studentGender: string
): boolean {
  const sCat = studentCategory.toUpperCase().trim();
  const sGen = studentGender.toUpperCase() === "F" ? "F" : "M";

  // Primary field: allottedCategory (new CSVs) or eligibleCategory (old CSVs)
  const primary = record.allottedCategory || record.eligibleCategory;

  return matchesCategoryString(primary, sCat, sGen) ||
    (record.eligibleCategory !== record.allottedCategory &&
      matchesCategoryString(record.eligibleCategory, sCat, sGen));
}

function matchesCategoryString(catStr: string, sCat: string, sGen: string): boolean {
  const cat = catStr.toUpperCase().trim();
  if (!cat) return false;

  // Skip Freedom Fighter pool — not a student-selectable category
  if (cat.startsWith("FW/")) return false;

  // EWS: matches if student is EWS
  if (sCat === "EWS") {
    return cat === "EWS" || cat.startsWith("EWS/");
  }

  // For UR, OBC, SC, ST: category prefix must match
  if (!cat.startsWith(sCat + "/")) return false;

  // Check gender from the category string
  // Format: CATEGORY/STATE/GENDER where STATE is X (any) or S (state), GENDER is M, F, or OP (open)
  const parts = cat.split("/");
  if (parts.length >= 3) {
    const genderPart = parts[2]; // M, F, or OP
    if (genderPart === "F") return sGen === "F";
    if (genderPart === "M") return sGen === "M";
    // "OP" = open pool (any gender)
  }

  return true;
}
