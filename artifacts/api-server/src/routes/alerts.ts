import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, alertsTable } from "@workspace/db";

const router = Router();

// GET /alerts/active — must be before /:id
router.get("/alerts/active", async (req, res) => {
  const alerts = await db
    .select()
    .from(alertsTable)
    .where(eq(alertsTable.status, "active"))
    .orderBy(desc(alertsTable.createdAt));
  res.json(alerts.map((a) => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
    dismissedAt: a.dismissedAt?.toISOString() ?? null,
  })));
});

// GET /alerts
router.get("/alerts", async (req, res) => {
  const { status, type } = req.query;
  let alerts = await db.select().from(alertsTable).orderBy(desc(alertsTable.createdAt));
  if (status) alerts = alerts.filter((a) => a.status === status);
  if (type) alerts = alerts.filter((a) => a.type === type);
  res.json(alerts.map((a) => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
    dismissedAt: a.dismissedAt?.toISOString() ?? null,
  })));
});

// PATCH /alerts/:id/dismiss
router.patch("/alerts/:id/dismiss", async (req, res) => {
  const id = parseInt(req.params.id);
  const [alert] = await db
    .update(alertsTable)
    .set({ status: "dismissed", dismissedAt: new Date() })
    .where(eq(alertsTable.id, id))
    .returning();
  if (!alert) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
    ...alert,
    createdAt: alert.createdAt.toISOString(),
    dismissedAt: alert.dismissedAt?.toISOString() ?? null,
  });
});

export default router;
