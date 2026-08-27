import { createInsertSchema } from "drizzle-zod";
import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { reportsTable } from "./reports";
import { usersTable } from "./users";
import { z } from "zod/v4";

export const statusHistoryTable = pgTable("civic_status_history", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => reportsTable.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  changedBy: integer("changed_by").notNull().references(() => usersTable.id),
  changedByName: text("changed_by_name").notNull(),
  changedByRole: text("changed_by_role").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStatusHistorySchema = createInsertSchema(statusHistoryTable).omit({ id: true, createdAt: true });
export type InsertStatusHistory = z.infer<typeof insertStatusHistorySchema>;
export type StatusHistory = typeof statusHistoryTable.$inferSelect;