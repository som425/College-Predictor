// Pre-load the bundled sample CSV at server startup so the app has data immediately
import { createReadStream, existsSync } from "fs";
import { join } from "path";
import csv from "csv-parser";
import { setRecords, type CollegeRecord } from "./csvStore.js";
import { logger } from "./logger.js";

// Path to the attached CSV — resolved from the workspace root (works both in src and dist)
const CSV_PATH = join(process.cwd(), "../../attached_assets/Arranged_CommonView_1780050013286.csv");

export async function seedFromCsv(): Promise<void> {
  if (!existsSync(CSV_PATH)) {
    logger.info("No sample CSV found, skipping pre-load");
    return;
  }

  return new Promise((resolve) => {
    const records: CollegeRecord[] = [];

    createReadStream(CSV_PATH)
      .pipe(csv())
      .on("data", (row: Record<string, string>) => {
        const instituteName = row["Institute_Name"] ?? row["College"] ?? "";
        if (!instituteName) return;

        const record: CollegeRecord = {
          sNo: parseInt(row["S_No"] ?? "0") || null,
          instituteName,
          instituteType: row["Institute_Type"] ?? "private",
          fw: row["FW"] ?? "N",
          branch: row["Branch"] ?? "",
          openingRank: parseInt(row["Opening_Rank"] ?? "0") || 0,
          closingRank: parseInt(row["Closing_Rank"] ?? "0") || 0,
          eligibleCategory: row["Eligible_Category"] ?? "UR/X/M",
          allottedCategory: row["Allotted_Category"] ?? "UR/X/OP",
          totalAllotted: parseInt(row["Total_Allotted"] ?? "0") || null,
        };

        if (record.closingRank > 0) {
          records.push(record);
        }
      })
      .on("end", () => {
        if (records.length > 0) {
          setRecords(records, "Arranged_CommonView_1780050013286.csv");
          logger.info({ count: records.length }, "Pre-loaded sample CSV data");
        }
        resolve();
      })
      .on("error", (err: Error) => {
        logger.error({ err }, "Failed to pre-load sample CSV");
        resolve();
      });
  });
}
