import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, staffTable, attendanceTable } from "@workspace/db";

const router = Router();

// GET /staff/duty/summary — must be before /:id
router.get("/staff/duty/summary", async (req, res) => {
  const staff = await db.select().from(staffTable);
  const totalOnDuty = staff.filter((s) => s.status === "on_duty").length;
  const totalOffDuty = staff.filter((s) => s.status === "off_duty").length;
  const totalOnLeave = staff.filter((s) => s.status === "on_leave").length;

  const roles = ["doctor", "nurse", "pharmacist", "administrator", "healthcare_worker"];
  const byRole = roles.map((role) => {
    const roleStaff = staff.filter((s) => s.role === role);
    return {
      role,
      onDuty: roleStaff.filter((s) => s.status === "on_duty").length,
      offDuty: roleStaff.filter((s) => s.status === "off_duty").length,
      onLeave: roleStaff.filter((s) => s.status === "on_leave").length,
    };
  });

  res.json({ totalOnDuty, totalOffDuty, totalOnLeave, byRole });
});

// GET /staff
router.get("/staff", async (req, res) => {
  const { role, onDuty } = req.query;
  let staff = await db.select().from(staffTable).orderBy(staffTable.name);
  if (role) staff = staff.filter((s) => s.role === role);
  if (onDuty === "true") staff = staff.filter((s) => s.status === "on_duty");
  res.json(staff.map((s) => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  })));
});

// POST /staff
router.post("/staff", async (req, res) => {
  const data = req.body;
  const [member] = await db.insert(staffTable).values({
    name: data.name,
    role: data.role,
    department: data.department,
    phone: data.phone,
    email: data.email ?? null,
    shift: data.shift,
    qualifications: data.qualifications ?? null,
    status: "on_duty",
  }).returning();
  res.status(201).json({
    ...member,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
  });
});

// GET /staff/:id
router.get("/staff/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [member] = await db.select().from(staffTable).where(eq(staffTable.id, id));
  if (!member) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
    ...member,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
  });
});

// PATCH /staff/:id
router.patch("/staff/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [member] = await db
    .update(staffTable)
    .set({ ...req.body, updatedAt: new Date() })
    .where(eq(staffTable.id, id))
    .returning();
  if (!member) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
    ...member,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
  });
});

// GET /attendance
router.get("/attendance", async (req, res) => {
  const { date, staffId } = req.query;
  let logs = await db.select().from(attendanceTable).orderBy(desc(attendanceTable.createdAt));
  if (date) logs = logs.filter((l) => l.date === date);
  if (staffId) logs = logs.filter((l) => l.staffId === parseInt(staffId as string));

  const staff = await db.select().from(staffTable);
  const staffMap = Object.fromEntries(staff.map((s) => [s.id, s]));

  res.json(
    logs.map((l) => ({
      ...l,
      staffName: staffMap[l.staffId]?.name ?? null,
      staffRole: staffMap[l.staffId]?.role ?? null,
      createdAt: l.createdAt.toISOString(),
    })),
  );
});

// POST /attendance
router.post("/attendance", async (req, res) => {
  const { staffId, shift, checkInTime, notes } = req.body;
  const today = new Date().toISOString().slice(0, 10);
  const [log] = await db.insert(attendanceTable).values({
    staffId,
    date: today,
    checkInTime,
    shift,
    notes: notes ?? null,
  }).returning();

  await db.update(staffTable).set({ status: "on_duty", updatedAt: new Date() }).where(eq(staffTable.id, staffId));

  const [member] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));
  res.status(201).json({
    ...log,
    staffName: member?.name ?? null,
    staffRole: member?.role ?? null,
    createdAt: log.createdAt.toISOString(),
  });
});

// PATCH /attendance/:id
router.patch("/attendance/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [log] = await db
    .update(attendanceTable)
    .set(req.body)
    .where(eq(attendanceTable.id, id))
    .returning();
  if (!log) { res.status(404).json({ error: "Not found" }); return; }

  if (req.body.checkOutTime) {
    const [member] = await db.select().from(staffTable).where(eq(staffTable.id, log.staffId));
    if (member) {
      await db.update(staffTable).set({ status: "off_duty", updatedAt: new Date() }).where(eq(staffTable.id, log.staffId));
    }
  }

  const [member] = await db.select().from(staffTable).where(eq(staffTable.id, log.staffId));
  res.json({
    ...log,
    staffName: member?.name ?? null,
    staffRole: member?.role ?? null,
    createdAt: log.createdAt.toISOString(),
  });
});

export default router;
