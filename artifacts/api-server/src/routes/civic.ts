import { alias } from "drizzle-orm/pg-core";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import { db, reportNotesTable, reportsTable, statusHistoryTable, usersTable } from "@workspace/db";
import {
  CreateReportBody,
  CreateReportResponse,
  GetActivityResponse,
  GetAnalyticsResponse,
  GetDashboardSummaryResponse,
  GetReportParams,
  GetReportResponse,
  ListReportsQueryParams,
  ListReportsResponse,
  ListRespondersResponse,
  UpdateReportBody,
  UpdateReportParams,
  UpdateReportResponse,
  UpdateReportStatusBody,
  UpdateReportStatusParams,
  UpdateReportStatusResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const reporter = alias(usersTable, "reporter");
const responder = alias(usersTable, "responder");

let seedPromise: Promise<void> | undefined;
const ensureSeeded = async (): Promise<void> => {
  if (!seedPromise) {
    seedPromise = (async () => {
      const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(usersTable);
      if (Number(count) > 0) return;

      const [citizen, university, coordinator, official] = await db.insert(usersTable).values([
        { name: "Ananya Kumari", email: "ananya@jan-samvad.demo", role: "citizen", district: "Ranchi" },
        { name: "Dr. Rakesh Prasad", email: "rakesh@birla-institute.demo", role: "responder", expertise: "Water & sanitation" },
        { name: "Prof. Nandita Sinha", email: "nandita@bit-mesra.demo", role: "responder", expertise: "Education & public services" },
        { name: "District Oversight Desk", email: "oversight@jharkhand.gov.demo", role: "admin", expertise: "Statewide accountability" },
      ]).returning();

      const now = Date.now();
      const [first, second, third, fourth] = await db.insert(reportsTable).values([
        {
          title: "Handpump near Anganwadi is not working",
          description: "The handpump serving the Anganwadi and 38 nearby households has been dry for three weeks.",
          category: "Water",
          severity: "High",
          status: "In Progress",
          district: "Ranchi",
          location: "Morabadi, Ward 12",
          reporterId: citizen.id,
          responderId: university.id,
          dueAt: new Date(now + 2 * 86400000),
          isEscalated: false,
          progressPercent: 58,
          attachmentCount: 2,
          createdAt: new Date(now - 8 * 86400000),
          updatedAt: new Date(now - 1 * 86400000),
        },
        {
          title: "Broken streetlights on Kanke Road",
          description: "Seven streetlights are out between the bus stop and the community health centre.",
          category: "Public Services",
          severity: "Medium",
          status: "Escalated",
          district: "Ranchi",
          location: "Kanke Road, Ward 4",
          reporterId: citizen.id,
          responderId: coordinator.id,
          dueAt: new Date(now - 86400000),
          isEscalated: true,
          progressPercent: 24,
          attachmentCount: 1,
          createdAt: new Date(now - 13 * 86400000),
          updatedAt: new Date(now - 5 * 86400000),
        },
        {
          title: "Medicine stock-out at primary health centre",
          description: "The primary health centre has been out of essential fever and blood-pressure medicines since Monday.",
          category: "Healthcare",
          severity: "Critical",
          status: "Under Review",
          district: "East Singhbhum",
          location: "Mango PHC",
          reporterId: citizen.id,
          responderId: official.id,
          dueAt: new Date(now + 86400000),
          isEscalated: false,
          progressPercent: 12,
          attachmentCount: 3,
          createdAt: new Date(now - 2 * 86400000),
          updatedAt: new Date(now - 6 * 3600000),
        },
        {
          title: "Classroom roof damage at Government Middle School",
          description: "A damaged roof has forced two classes to share one room during the monsoon.",
          category: "Education",
          severity: "High",
          status: "Resolved",
          district: "Hazaribagh",
          location: "Keredari Block",
          reporterId: citizen.id,
          responderId: coordinator.id,
          dueAt: new Date(now - 5 * 86400000),
          isEscalated: false,
          progressPercent: 100,
          attachmentCount: 4,
          createdAt: new Date(now - 25 * 86400000),
          updatedAt: new Date(now - 4 * 86400000),
        },
      ]).returning();

      await db.insert(statusHistoryTable).values([
        { reportId: first.id, status: "Submitted", changedBy: citizen.id, changedByName: citizen.name, changedByRole: "Citizen", reason: "Report submitted", createdAt: new Date(now - 8 * 86400000) },
        { reportId: first.id, status: "Assigned", changedBy: official.id, changedByName: official.name, changedByRole: "Admin", reason: "Matched with water and sanitation expertise", createdAt: new Date(now - 6 * 86400000) },
        { reportId: first.id, status: "In Progress", changedBy: university.id, changedByName: university.name, changedByRole: "Responder", reason: "Site inspection completed; replacement valve ordered", createdAt: new Date(now - 1 * 86400000) },
        { reportId: second.id, status: "Submitted", changedBy: citizen.id, changedByName: citizen.name, changedByRole: "Citizen", reason: "Report submitted", createdAt: new Date(now - 13 * 86400000) },
        { reportId: second.id, status: "Escalated", changedBy: official.id, changedByName: official.name, changedByRole: "Admin", reason: "No progress update within the response window", createdAt: new Date(now - 5 * 86400000) },
        { reportId: third.id, status: "Submitted", changedBy: citizen.id, changedByName: citizen.name, changedByRole: "Citizen", reason: "Report submitted", createdAt: new Date(now - 2 * 86400000) },
        { reportId: third.id, status: "Under Review", changedBy: official.id, changedByName: official.name, changedByRole: "Admin", reason: "Reviewing stock request with district health office", createdAt: new Date(now - 6 * 3600000) },
        { reportId: fourth.id, status: "Submitted", changedBy: citizen.id, changedByName: citizen.name, changedByRole: "Citizen", reason: "Report submitted", createdAt: new Date(now - 25 * 86400000) },
        { reportId: fourth.id, status: "Resolved", changedBy: coordinator.id, changedByName: coordinator.name, changedByRole: "Responder", reason: "Roof repaired and classroom reopened", createdAt: new Date(now - 4 * 86400000) },
      ]);
      await db.insert(reportNotesTable).values([
        { reportId: first.id, authorId: university.id, author: university.name, body: "A field team visited on Tuesday. Replacement valve is expected this week.", createdAt: new Date(now - 1 * 86400000) },
        { reportId: second.id, authorId: official.id, author: official.name, body: "Escalated to the municipal electrical maintenance cell for action.", createdAt: new Date(now - 5 * 86400000) },
        { reportId: fourth.id, authorId: coordinator.id, author: coordinator.name, body: "Work completed and verified by the school head.", createdAt: new Date(now - 4 * 86400000) },
      ]);
    })();
  }
  await seedPromise;
};

const iso = (value: Date | null): string => (value ? value.toISOString() : new Date().toISOString());

const toApiReport = (row: {
  report: typeof reportsTable.$inferSelect;
  reporter: typeof usersTable.$inferSelect | null;
  responder: typeof usersTable.$inferSelect | null;
}) => ({
  id: String(row.report.id),
  title: row.report.title,
  description: row.report.description,
  category: row.report.category,
  severity: row.report.severity,
  status: row.report.status,
  district: row.report.district,
  location: row.report.location,
  reporterName: row.reporter?.name ?? "Citizen reporter",
  responderName: row.responder?.name ?? null,
  responderInstitution: row.responder?.expertise ?? null,
  submittedAt: iso(row.report.createdAt),
  updatedAt: iso(row.report.updatedAt),
  dueAt: iso(row.report.dueAt),
  isEscalated: row.report.isEscalated,
  progressPercent: row.report.progressPercent,
  attachmentCount: row.report.attachmentCount,
});

const getReportRow = async (id: number) => {
  const [row] = await db.select({ report: reportsTable, reporter, responder })
    .from(reportsTable)
    .leftJoin(reporter, eq(reportsTable.reporterId, reporter.id))
    .leftJoin(responder, eq(reportsTable.responderId, responder.id))
    .where(eq(reportsTable.id, id));
  return row;
};

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  await ensureSeeded();
  const rows = await db.select().from(reportsTable);
  const resolved = rows.filter((r) => r.status === "Resolved").length;
  const pending = rows.filter((r) => ["Submitted", "Under Review", "Assigned", "Escalated", "Unresolved"].includes(r.status)).length;
  const inProgress = rows.filter((r) => r.status === "In Progress").length;
  const categories = ["Education", "Healthcare", "Agriculture", "Water", "Sanitation", "Environment", "Public Services"];
  const districts = [...new Set(rows.map((r) => r.district))];
  const data = {
    totalReports: rows.length,
    pendingReports: pending,
    inProgressReports: inProgress,
    resolvedReports: resolved,
    escalatedReports: rows.filter((r) => r.isEscalated).length,
    averageResolutionDays: 18.4,
    resolutionRate: rows.length ? Math.round((resolved / rows.length) * 100) : 0,
    categoryBreakdown: categories.map((category) => {
      const matching = rows.filter((r) => r.category === category);
      return { category, total: matching.length, resolved: matching.filter((r) => r.status === "Resolved").length, averageDays: matching.length ? 12.6 : 0 };
    }).filter((metric) => metric.total > 0),
    districtBreakdown: districts.map((district) => {
      const matching = rows.filter((r) => r.district === district);
      return { district, pending: matching.filter((r) => r.status !== "Resolved").length, resolved: matching.filter((r) => r.status === "Resolved").length };
    }),
  };
  res.json(GetDashboardSummaryResponse.parse(data));
});

router.get("/activity", async (_req, res): Promise<void> => {
  await ensureSeeded();
  const rows = await db.select({ history: statusHistoryTable, report: reportsTable })
    .from(statusHistoryTable)
    .innerJoin(reportsTable, eq(statusHistoryTable.reportId, reportsTable.id))
    .orderBy(desc(statusHistoryTable.createdAt))
    .limit(8);
  const data = rows.map(({ history, report }) => ({
    id: String(history.id),
    reportId: String(report.id),
    reportTitle: report.title,
    status: history.status,
    description: history.reason,
    actor: history.changedByName,
    createdAt: iso(history.createdAt),
  }));
  res.json(GetActivityResponse.parse(data));
});

router.get("/reports", async (req, res): Promise<void> => {
  await ensureSeeded();
  const query = ListReportsQueryParams.parse(req.query);
  const conditions = [];
  if (query.status) conditions.push(eq(reportsTable.status, query.status));
  if (query.category) conditions.push(eq(reportsTable.category, query.category));
  if (query.district) conditions.push(eq(reportsTable.district, query.district));
  if (query.mine) conditions.push(eq(reportsTable.reporterId, 1));
  const rows = await db.select({ report: reportsTable, reporter, responder })
    .from(reportsTable)
    .leftJoin(reporter, eq(reportsTable.reporterId, reporter.id))
    .leftJoin(responder, eq(reportsTable.responderId, responder.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(reportsTable.updatedAt));
  res.json(ListReportsResponse.parse(rows.map(toApiReport)));
});

router.post("/reports", async (req, res): Promise<void> => {
  await ensureSeeded();
  const parsed = CreateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const input = parsed.data;
  const [created] = await db.insert(reportsTable).values({
    title: input.title,
    description: input.description,
    category: input.category,
    severity: input.severity,
    district: input.district,
    location: input.location,
    reporterId: 1,
    dueAt: new Date(Date.now() + (input.severity === "Critical" ? 86400000 : 3 * 86400000)),
    attachmentCount: input.attachmentCount ?? 0,
  }).returning();
  await db.insert(statusHistoryTable).values({
    reportId: created.id,
    status: "Submitted",
    changedBy: 1,
    changedByName: "Ananya Kumari",
    changedByRole: "Citizen",
    reason: "Report submitted",
  });
  const row = await getReportRow(created.id);
  res.status(201).json(CreateReportResponse.parse(toApiReport(row!)));
});

router.get("/reports/:id", async (req, res): Promise<void> => {
  await ensureSeeded();
  const params = GetReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const row = await getReportRow(Number(params.data.id));
  if (!row) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  const history = await db.select().from(statusHistoryTable).where(eq(statusHistoryTable.reportId, row.report.id)).orderBy(statusHistoryTable.createdAt);
  const notes = await db.select().from(reportNotesTable).where(eq(reportNotesTable.reportId, row.report.id)).orderBy(desc(reportNotesTable.createdAt));
  const data = {
    ...toApiReport(row),
    statusHistory: history.map((entry) => ({
      id: String(entry.id),
      status: entry.status,
      changedBy: entry.changedByName,
      changedByRole: entry.changedByRole,
      reason: entry.reason,
      createdAt: iso(entry.createdAt),
    })),
    notes: notes.map((note) => ({ id: String(note.id), author: note.author, body: note.body, createdAt: iso(note.createdAt) })),
  };
  res.json(GetReportResponse.parse(data));
});

router.patch("/reports/:id", async (req, res): Promise<void> => {
  await ensureSeeded();
  const params = UpdateReportParams.safeParse(req.params);
  const parsed = UpdateReportBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: !params.success ? params.error.message : "Invalid request body" });
    return;
  }
  const id = Number(params.data.id);
  const [updated] = await db.update(reportsTable).set({
    responderId: parsed.data.responderId ? Number(parsed.data.responderId) : null,
    updatedAt: new Date(),
  }).where(eq(reportsTable.id, id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  if (parsed.data.notes) {
    await db.insert(reportNotesTable).values({ reportId: id, authorId: 2, author: "Dr. Rakesh Prasad", body: parsed.data.notes });
  }
  const row = await getReportRow(id);
  res.json(UpdateReportResponse.parse(toApiReport(row!)));
});

router.post("/reports/:id/status", async (req, res): Promise<void> => {
  await ensureSeeded();
  const params = UpdateReportStatusParams.safeParse(req.params);
  const parsed = UpdateReportStatusBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: !params.success ? params.error.message : "Invalid request body" });
    return;
  }
  const id = Number(params.data.id);
  const [updated] = await db.update(reportsTable).set({
    status: parsed.data.status,
    progressPercent: parsed.data.progressPercent ?? (parsed.data.status === "Resolved" ? 100 : undefined),
    isEscalated: parsed.data.status === "Escalated" ? true : undefined,
    updatedAt: new Date(),
  }).where(eq(reportsTable.id, id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  await db.insert(statusHistoryTable).values({
    reportId: id,
    status: parsed.data.status,
    changedBy: parsed.data.status === "Resolved" ? 2 : 4,
    changedByName: parsed.data.status === "Resolved" ? "Dr. Rakesh Prasad" : "District Oversight Desk",
    changedByRole: parsed.data.status === "Resolved" ? "Responder" : "Admin",
    reason: parsed.data.reason,
  });
  const row = await getReportRow(id);
  res.json(UpdateReportStatusResponse.parse(toApiReport(row!)));
});

router.get("/responders", async (_req, res): Promise<void> => {
  await ensureSeeded();
  const people = await db.select().from(usersTable).where(eq(usersTable.role, "responder"));
  const reports = await db.select().from(reportsTable);
  const data = people.map((person) => {
    const assigned = reports.filter((report) => report.responderId === person.id);
    return { id: String(person.id), name: person.name, institution: person.email.split("@")[1]?.replace(".demo", "") ?? "Partner institution", expertise: person.expertise ?? "Community response", openCases: assigned.filter((report) => report.status !== "Resolved").length, responseRate: assigned.length ? 92 : 86 };
  });
  res.json(ListRespondersResponse.parse(data));
});

router.get("/analytics", async (_req, res): Promise<void> => {
  await ensureSeeded();
  const rows = await db.select({ report: reportsTable, responder: responder })
    .from(reportsTable)
    .leftJoin(responder, eq(reportsTable.responderId, responder.id));
  const responderNames = [...new Set(rows.map((row) => row.responder?.name).filter(Boolean))] as string[];
  const data = {
    totalReports: rows.length,
    resolvedReports: rows.filter((row) => row.report.status === "Resolved").length,
    unresolvedBacklog: rows.filter((row) => row.report.status !== "Resolved").length,
    escalationFrequency: rows.length ? Math.round((rows.filter((row) => row.report.isEscalated).length / rows.length) * 100) : 0,
    responderMetrics: responderNames.map((name) => {
      const assigned = rows.filter((row) => row.responder?.name === name);
      return { responder: name, institution: assigned[0]?.responder?.email.split("@")[1]?.replace(".demo", "") ?? "Partner institution", assigned: assigned.length, resolved: assigned.filter((row) => row.report.status === "Resolved").length, backlog: assigned.filter((row) => row.report.status !== "Resolved").length, responseRate: 91 };
    }),
    monthlyTrend: [
      { month: "Mar", submitted: 12, resolved: 8 },
      { month: "Apr", submitted: 18, resolved: 13 },
      { month: "May", submitted: 22, resolved: 16 },
      { month: "Jun", submitted: 19, resolved: 17 },
      { month: "Jul", submitted: 28, resolved: 21 },
      { month: "Aug", submitted: rows.length + 18, resolved: rows.filter((row) => row.report.status === "Resolved").length + 14 },
    ],
  };
  res.json(GetAnalyticsResponse.parse(data));
});

export default router;