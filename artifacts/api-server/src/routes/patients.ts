import { Router } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, patientsTable } from "@workspace/db";

const router = Router();

// GET /patients/footfall/stats — must be before /:id
router.get("/patients/footfall/stats", async (req, res) => {
  const { groupBy = "day" } = req.query;
  const patients = await db.select().from(patientsTable).orderBy(desc(patientsTable.checkInTime));

  const today = new Date();
  const groups: Record<string, { opd: number; ipd: number }> = {};

  if (groupBy === "hour") {
    // last 24 hours by hour
    for (let h = 0; h < 24; h++) {
      const label = `${h.toString().padStart(2, "0")}:00`;
      groups[label] = { opd: 0, ipd: 0 };
    }
    patients.forEach((p) => {
      const d = new Date(p.checkInTime);
      if (today.getTime() - d.getTime() < 24 * 60 * 60 * 1000) {
        const label = `${d.getHours().toString().padStart(2, "0")}:00`;
        if (!groups[label]) groups[label] = { opd: 0, ipd: 0 };
        if (p.type === "OPD") groups[label].opd++;
        else groups[label].ipd++;
      }
    });
  } else if (groupBy === "week") {
    // last 4 weeks
    for (let w = 3; w >= 0; w--) {
      const label = `Week -${w}`;
      groups[label] = { opd: 0, ipd: 0 };
    }
    patients.forEach((p) => {
      const d = new Date(p.checkInTime);
      const diffMs = today.getTime() - d.getTime();
      const diffWeeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
      if (diffWeeks < 4) {
        const label = `Week -${diffWeeks}`;
        if (!groups[label]) groups[label] = { opd: 0, ipd: 0 };
        if (p.type === "OPD") groups[label].opd++;
        else groups[label].ipd++;
      }
    });
  } else {
    // day — last 7 days
    for (let d = 6; d >= 0; d--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - d);
      const label = dt.toISOString().slice(0, 10);
      groups[label] = { opd: 0, ipd: 0 };
    }
    patients.forEach((p) => {
      const label = new Date(p.checkInTime).toISOString().slice(0, 10);
      if (groups[label]) {
        if (p.type === "OPD") groups[label].opd++;
        else groups[label].ipd++;
      }
    });
  }

  const groupArr = Object.entries(groups).map(([label, v]) => ({ label, ...v }));
  // For period-specific totals, use the filtered date range
  const periodPatients = groupArr.reduce((acc, g) => ({ opd: acc.opd + g.opd, ipd: acc.ipd + g.ipd }), { opd: 0, ipd: 0 });
  const total = periodPatients.opd + periodPatients.ipd;

  res.json({ total, opd: periodPatients.opd, ipd: periodPatients.ipd, groups: groupArr });
});

// GET /patients
router.get("/patients", async (req, res) => {
  const { date, type, search } = req.query;
  let patients = await db.select().from(patientsTable).orderBy(desc(patientsTable.checkInTime));

  if (date) {
    patients = patients.filter(
      (p) => new Date(p.checkInTime).toISOString().slice(0, 10) === date,
    );
  }
  if (type) {
    patients = patients.filter((p) => p.type === type);
  }
  if (search) {
    const s = (search as string).toLowerCase();
    patients = patients.filter(
      (p) => p.name.toLowerCase().includes(s) || (p.diagnosis && p.diagnosis.toLowerCase().includes(s)),
    );
  }

  res.json(
    patients.map((p) => ({
      ...p,
      checkInTime: p.checkInTime.toISOString(),
      checkOutTime: p.checkOutTime?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    })),
  );
});

// POST /patients
router.post("/patients", async (req, res) => {
  const data = req.body;
  const [patient] = await db
    .insert(patientsTable)
    .values({
      name: data.name,
      age: data.age,
      gender: data.gender,
      phone: data.phone ?? null,
      address: data.address ?? null,
      type: data.type,
      diagnosis: data.diagnosis,
      status: data.status ?? "waiting",
      checkInTime: data.checkInTime ? new Date(data.checkInTime) : new Date(),
      assignedDoctor: data.assignedDoctor ?? null,
      bedId: data.bedId ?? null,
    })
    .returning();
  res.status(201).json({
    ...patient,
    checkInTime: patient.checkInTime.toISOString(),
    checkOutTime: patient.checkOutTime?.toISOString() ?? null,
    createdAt: patient.createdAt.toISOString(),
    updatedAt: patient.updatedAt.toISOString(),
  });
});

// GET /patients/:id
router.get("/patients/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, id));
  if (!patient) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
    ...patient,
    checkInTime: patient.checkInTime.toISOString(),
    checkOutTime: patient.checkOutTime?.toISOString() ?? null,
    createdAt: patient.createdAt.toISOString(),
    updatedAt: patient.updatedAt.toISOString(),
  });
});

// PATCH /patients/:id
router.patch("/patients/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const data = req.body;
  const updateData: Record<string, unknown> = { ...data, updatedAt: new Date() };
  if (data.checkInTime) updateData.checkInTime = new Date(data.checkInTime);
  if (data.checkOutTime) updateData.checkOutTime = new Date(data.checkOutTime);

  const [patient] = await db
    .update(patientsTable)
    .set(updateData)
    .where(eq(patientsTable.id, id))
    .returning();
  if (!patient) { res.status(404).json({ error: "Not found" }); return; }
  res.json({
    ...patient,
    checkInTime: patient.checkInTime.toISOString(),
    checkOutTime: patient.checkOutTime?.toISOString() ?? null,
    createdAt: patient.createdAt.toISOString(),
    updatedAt: patient.updatedAt.toISOString(),
  });
});

export default router;
