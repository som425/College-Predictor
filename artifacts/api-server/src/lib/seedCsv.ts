// Pre-load all 3 bundled CSV files at server startup
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { setRecords, type RoundKey } from "./csvStore.js";
import { parseCsvBuffer } from "./csvParser.js";
import { logger } from "./logger.js";

// Resolve path relative to the workspace root
const WORKSPACE_ROOT = join(process.cwd(), "../../");

const SEED_FILES: { round: RoundKey; paths: string[]; label: string }[] = [
  {
    round: "first_round",
    label: "First Round",
    paths: [
      "attached_assets/Book1(First_Round)_1780055289409.csv",
      "attached_assets/Arranged_CommonView_1780050013286.csv", // fallback
    ],
  },
  {
    round: "upgrade_round",
    label: "Upgrade Round",
    paths: [
      "attached_assets/Book1(1st_round_upgrade)_1780055289406.csv",
    ],
  },
  {
    round: "second_round",
    label: "Second Round",
    paths: [
      "attached_assets/Book1(Second_round)_1780055289410.csv",
    ],
  },
];

export async function seedFromCsv(): Promise<void> {
  for (const entry of SEED_FILES) {
    let loaded = false;

    for (const relPath of entry.paths) {
      const fullPath = join(WORKSPACE_ROOT, relPath);
      if (!existsSync(fullPath)) continue;

      try {
        const buffer = readFileSync(fullPath);
        const records = await parseCsvBuffer(buffer);

        if (records.length > 0) {
          setRecords(entry.round, records, relPath.split("/").pop() ?? relPath);
          logger.info({ round: entry.round, count: records.length, file: relPath }, `Pre-loaded ${entry.label}`);
          loaded = true;
          break;
        }
      } catch (err) {
        logger.error({ err, round: entry.round, path: relPath }, "Failed to seed CSV");
      }
    }

    if (!loaded) {
      logger.warn({ round: entry.round }, `No CSV data found for ${entry.label}`);
    }
  }
}
