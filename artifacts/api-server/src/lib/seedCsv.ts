// Pre-load all 3 bundled CSV files into the DB at server startup (only if DB is empty for that round)
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { db } from "@workspace/db";
import { collegeRecordsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { parseCsvBuffer } from "./csvParser.js";
import { logger } from "./logger.js";

const WORKSPACE_ROOT = join(process.cwd(), "../../");

type RoundKey = "first_round" | "upgrade_round" | "second_round";

const SEED_FILES: { round: RoundKey; paths: string[]; label: string }[] = [
  {
    round: "first_round",
    label: "First Round",
    paths: ["attached_assets/Book1(First_Round)_1780055289409.csv"],
  },
  {
    round: "upgrade_round",
    label: "Upgrade Round",
    paths: ["attached_assets/Book1(1st_round_upgrade)_1780055289406.csv"],
  },
  {
    round: "second_round",
    label: "Second Round",
    paths: ["attached_assets/Book1(Second_round)_1780055289410.csv"],
  },
];

export async function seedFromCsv(): Promise<void> {
  for (const entry of SEED_FILES) {
    // Check if this round already has data in DB
    const existing = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(collegeRecordsTable)
      .where(eq(collegeRecordsTable.roundType, entry.round));

    if ((existing[0]?.count ?? 0) > 0) {
      logger.info({ round: entry.round, count: existing[0]?.count }, "Round already seeded, skipping");
      continue;
    }

    // Load from CSV file
    for (const relPath of entry.paths) {
      const fullPath = join(WORKSPACE_ROOT, relPath);
      if (!existsSync(fullPath)) continue;

      try {
        const buffer = readFileSync(fullPath);
        const parsed = await parseCsvBuffer(buffer);
        if (parsed.length === 0) continue;

        // Insert in batches of 500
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
          roundType: entry.round,
          sourceFile: relPath.split("/").pop() ?? relPath,
        }));

        for (let i = 0; i < rows.length; i += 500) {
          await db.insert(collegeRecordsTable).values(rows.slice(i, i + 500));
        }

        logger.info({ round: entry.round, count: rows.length, file: relPath }, `Seeded ${entry.label}`);
        break;
      } catch (err) {
        logger.error({ err, round: entry.round }, "Seed error");
      }
    }
  }
}
