import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, medicinesTable, patientsTable, bedsTable, staffTable, alertsTable, medicineTransactionsTable } from "@workspace/db";

const router = Router();

// GET /dashboard/summary
router.get("/dashboard/summary", async (req, res) => {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  const [patients, beds, staff, medicines, alerts] = await Promise.all([
    db.select().from(patientsTable),
    db.select().from(bedsTable),
    db.select().from(staffTable),
    db.select().from(medicinesTable),
    db.select().from(alertsTable).where(eq(alertsTable.status, "active")),
  ]);

  const patientsToday = patients.filter(
    (p) => new Date(p.checkInTime).toISOString().slice(0, 10) === todayStr,
  );

  const thirtyDaysFromNow = new Date(today);
  thirtyDaysFromNow.setDate(today.getDate() + 30);

  res.json({
    patientsToday: patientsToday.length,
    opdToday: patientsToday.filter((p) => p.type === "OPD").length,
    ipdToday: patientsToday.filter((p) => p.type === "IPD").length,
    totalBeds: beds.length,
    occupiedBeds: beds.filter((b) => b.status === "occupied").length,
    availableBeds: beds.filter((b) => b.status === "available").length,
    staffOnDuty: staff.filter((s) => s.status === "on_duty").length,
    totalStaff: staff.length,
    lowStockCount: medicines.filter((m) => m.currentStock <= m.minimumStock).length,
    expiringMedicinesCount: medicines.filter((m) => {
      const exp = new Date(m.expiryDate);
      return exp <= thirtyDaysFromNow && exp >= today;
    }).length,
    activeAlertsCount: alerts.length,
    medicinesTotal: medicines.length,
  });
});

// GET /dashboard/patient-trends (last 7 days)
router.get("/dashboard/patient-trends", async (req, res) => {
  const patients = await db.select().from(patientsTable);
  const today = new Date();
  const days: { date: string; opd: number; ipd: number; total: number }[] = [];

  for (let d = 6; d >= 0; d--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - d);
    const dateStr = dt.toISOString().slice(0, 10);
    const dayPatients = patients.filter(
      (p) => new Date(p.checkInTime).toISOString().slice(0, 10) === dateStr,
    );
    days.push({
      date: dateStr,
      opd: dayPatients.filter((p) => p.type === "OPD").length,
      ipd: dayPatients.filter((p) => p.type === "IPD").length,
      total: dayPatients.length,
    });
  }
  res.json(days);
});

// GET /dashboard/medicine-consumption
router.get("/dashboard/medicine-consumption", async (req, res) => {
  const txns = await db
    .select()
    .from(medicineTransactionsTable)
    .where(eq(medicineTransactionsTable.type, "issue"));

  const medicines = await db.select().from(medicinesTable);
  const medMap = Object.fromEntries(medicines.map((m) => [m.id, m]));

  const consumption: Record<number, { name: string; unit: string; total: number }> = {};
  txns.forEach((t) => {
    if (!consumption[t.medicineId]) {
      const med = medMap[t.medicineId];
      consumption[t.medicineId] = { name: med?.name ?? "Unknown", unit: med?.unit ?? "", total: 0 };
    }
    consumption[t.medicineId].total += t.quantity;
  });

  const result = Object.values(consumption)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10)
    .map((c) => ({ medicineName: c.name, totalIssued: c.total, unit: c.unit }));

  res.json(result);
});

export default router;
