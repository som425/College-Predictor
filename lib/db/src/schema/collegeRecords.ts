import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const collegeRecordsTable = pgTable("college_records", {
  id: serial("id").primaryKey(),
  instituteName: text("institute_name").notNull(),
  instituteType: text("institute_type").notNull().default("private"),
  fw: text("fw").notNull().default("N"),
  branch: text("branch").notNull(),
  openingRank: integer("opening_rank").notNull().default(0),
  closingRank: integer("closing_rank").notNull(),
  allottedCategory: text("allotted_category").notNull(),
  eligibleCategory: text("eligible_category").notNull(),
  domicile: text("domicile").notNull().default(""),
  totalAllotted: integer("total_allotted"),
  roundType: text("round_type").notNull(), // first_round | upgrade_round | second_round
  sourceFile: text("source_file").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCollegeRecordSchema = createInsertSchema(collegeRecordsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertCollegeRecord = z.infer<typeof insertCollegeRecordSchema>;
export type CollegeRecord = typeof collegeRecordsTable.$inferSelect;
