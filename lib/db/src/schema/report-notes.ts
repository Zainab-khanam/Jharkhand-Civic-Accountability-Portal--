import { createInsertSchema } from "drizzle-zod";
import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { reportsTable } from "./reports";
import { usersTable } from "./users";
import { z } from "zod/v4";

export const reportNotesTable = pgTable("civic_report_notes", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => reportsTable.id, { onDelete: "cascade" }),
  authorId: integer("author_id").notNull().references(() => usersTable.id),
  author: text("author").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReportNoteSchema = createInsertSchema(reportNotesTable).omit({ id: true, createdAt: true });
export type InsertReportNote = z.infer<typeof insertReportNoteSchema>;
export type ReportNote = typeof reportNotesTable.$inferSelect;