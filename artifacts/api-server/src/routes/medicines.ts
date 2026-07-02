import { Router } from "express";
import { eq, like, sql, desc } from "drizzle-orm";
import { db, medicinesTable, medicineTransactionsTable } from "@workspace/db";

const router = Router();

// GET /medicines
router.get("/medicines", async (req, res) => {
  const { search, lowStockOnly } = req.query;
  let medicines = await db.select().from(medicinesTable).orderBy(desc(medicinesTable.updatedAt));
  if (search) {
    medicines = medicines.filter(
      (m) =>
        m.name.toLowerCase().includes((search as string).toLowerCase()) ||
        m.genericName.toLowerCase().includes((search as string).toLowerCase()),
    );
  }
  if (lowStockOnly === "true") {
    medicines = medicines.filter((m) => m.currentStock <= m.minimumStock);
  }
  res.json(medicines);
});

// POST /medicines
router.post("/medicines", async (req, res) => {
  const data = req.body;
  const [med] = await db
    .insert(medicinesTable)
    .values({
      name: data.name,
      genericName: data.genericName,
      category: data.category,
      currentStock: data.currentStock,
      unit: data.unit,
      minimumStock: data.minimumStock,
      expiryDate: data.expiryDate,
      batchNumber: data.batchNumber,
      supplier: data.supplier ?? null,
      notes: data.notes ?? null,
    })
    .returning();
  res.status(201).json(med);
});

// GET /medicines/low-stock  — must be before /:id
router.get("/medicines/low-stock", async (req, res) => {
  const meds = await db.select().from(medicinesTable);
  const lowStock = meds.filter((m) => m.currentStock <= m.minimumStock);
  res.json(lowStock);
});

// GET /medicines/:id
router.get("/medicines/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [med] = await db.select().from(medicinesTable).where(eq(medicinesTable.id, id));
  if (!med) { res.status(404).json({ error: "Not found" }); return; }
  res.json(med);
});

// PATCH /medicines/:id
router.patch("/medicines/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [med] = await db
    .update(medicinesTable)
    .set({ ...req.body, updatedAt: new Date() })
    .where(eq(medicinesTable.id, id))
    .returning();
  if (!med) { res.status(404).json({ error: "Not found" }); return; }
  res.json(med);
});

// DELETE /medicines/:id
router.delete("/medicines/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(medicinesTable).where(eq(medicinesTable.id, id));
  res.status(204).end();
});

// GET /medicines/:id/transactions
router.get("/medicines/:id/transactions", async (req, res) => {
  const id = parseInt(req.params.id);
  const [med] = await db.select().from(medicinesTable).where(eq(medicinesTable.id, id));
  const txns = await db
    .select()
    .from(medicineTransactionsTable)
    .where(eq(medicineTransactionsTable.medicineId, id))
    .orderBy(desc(medicineTransactionsTable.createdAt));
  const result = txns.map((t) => ({ ...t, medicineName: med?.name ?? null }));
  res.json(result);
});

// POST /medicines/:id/transactions
router.post("/medicines/:id/transactions", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid medicine ID" }); return; }

  const { type, quantity, performedBy, notes } = req.body;

  if (!["issue", "replenishment"].includes(type)) {
    res.status(400).json({ error: "type must be 'issue' or 'replenishment'" }); return;
  }
  const qty = parseInt(quantity);
  if (isNaN(qty) || qty <= 0) {
    res.status(400).json({ error: "quantity must be a positive integer" }); return;
  }
  if (!performedBy || typeof performedBy !== "string") {
    res.status(400).json({ error: "performedBy is required" }); return;
  }

  const [med] = await db.select().from(medicinesTable).where(eq(medicinesTable.id, id));
  if (!med) { res.status(404).json({ error: "Medicine not found" }); return; }

  if (type === "issue" && qty > med.currentStock) {
    res.status(422).json({
      error: `Insufficient stock. Available: ${med.currentStock} ${med.unit}, Requested: ${qty}`,
    }); return;
  }

  const newStock = type === "issue" ? med.currentStock - qty : med.currentStock + qty;

  await db
    .update(medicinesTable)
    .set({ currentStock: newStock, updatedAt: new Date() })
    .where(eq(medicinesTable.id, id));

  const [txn] = await db
    .insert(medicineTransactionsTable)
    .values({ medicineId: id, type, quantity: qty, performedBy, notes: notes ?? null })
    .returning();

  res.status(201).json({ ...txn, medicineName: med.name });
});

export default router;
