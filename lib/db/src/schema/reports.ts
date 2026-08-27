import { createInsertSchema } from "drizzle-zod";
import { integer, pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { z } from "zod/v4";

export const reportsTable = pgTable("civic_reports", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  severity: text("severity").notNull(),
  status: text("status").notNull().default("Submitted"),
  district: text("district").notNull(),
  location: text("location").notNull(),
  reporterId: integer("reporter_id").notNull().references(() => usersTable.id),
  responderId: integer("responder_id").references(() => usersTable.id),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  isEscalated: boolean("is_escalated").notNull().default(false),
  progressPercent: integer("progress_percent").notNull().default(0),
  attachmentCount: integer("attachment_count").notNull().default(0),
});

export const insertReportSchema = createInsertSchema(reportsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reportsTable.$inferSelect;