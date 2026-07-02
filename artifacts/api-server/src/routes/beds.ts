import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, bedsTable } from "@workspace/db";

const router = Router();

// GET /beds/occupancy/summary — must be before /:id
router.get("/beds/occupancy/summary", async (req, res) => {
  const beds = await db.select().from(bedsTable);
  const total = beds.length;
  const available = beds.filter((b) => b.status === "available").length;
  const occupied = beds.filter((b) => b.status === "occupied").length;
  const reserved = beds.filter((b) => b.status === "reserved").length;
  const maintenance = beds.filter((b) => b.status === "maintenance").length;
  const occupancyRate = total > 0 ? Math.round((occupied / total) * 100) : 0;

  const wardMap: Record<string, { total: number; available: number; occupied: number; reserved: number; maintenance: number }> = {};
  beds.forEach((b) => {
    if (!wardMap[b.ward]) wardMap[b.ward] = { total: 0, available: 0, occupied: 0, reserved: 0, maintenance: 0 };
    wardMap[b.ward].total++;
    wardMap[b.ward][b.status as keyof typeof wardMap[string]]++;
  });

  const byWard = Object.entries(wardMap).map(([ward, counts]) => ({ ward, ...counts }));

  res.json({ total, available, occupied, reserved, maintenance, occupancyRate, byWard });
});

// GET /beds
router.get("/beds", async (req, res) => {
  const { ward, status } = req.query;
  let beds = await db.select().from(bedsTable).orderBy(bedsTable.ward, bedsTable.bedNumber);
  if (ward) beds = beds.filter((b) => b.ward === ward);
  if (status) beds = beds.filter((b) => b.status === status);
  res.json(beds.map((b) => ({
    ...b,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  })));
});

// POST /beds
router.post("/beds", async (req, res) => {
  const [bed] = await db.insert(bedsTable).values({
    bedNumber: req.body.bedNumber,
    ward: req.body.ward,
    notes: req.body.notes ?? null,
  }).returning();
  res.status(201).json({
    ...bed,
    createdAt: bed.createdAt.toISOString(),
    updatedAt: bed.updatedAt.toISOString(),
  });
});

// PATCH /beds/:id
router.patch("/beds/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [bed] = await db
    .update(bedsTable)
    .set({ ...req.body, updatedAt: new Date() })
    .where(eq(bedsTable.id, id))
    .returning();
  if (!bed) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
    ...bed,
    createdAt: bed.createdAt.toISOString(),
    updatedAt: bed.updatedAt.toISOString(),
  });
});

export default router;
