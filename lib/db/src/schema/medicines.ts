import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const medicinesTable = pgTable("medicines", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  genericName: text("generic_name").notNull(),
  category: text("category").notNull(),
  currentStock: integer("current_stock").notNull().default(0),
  unit: text("unit").notNull(),
  minimumStock: integer("minimum_stock").notNull().default(10),
  expiryDate: text("expiry_date").notNull(),
  batchNumber: text("batch_number").notNull(),
  supplier: text("supplier"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMedicineSchema = createInsertSchema(medicinesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMedicine = z.infer<typeof insertMedicineSchema>;
export type Medicine = typeof medicinesTable.$inferSelect;

export const medicineTransactionsTable = pgTable("medicine_transactions", {
  id: serial("id").primaryKey(),
  medicineId: integer("medicine_id").notNull().references(() => medicinesTable.id),
  type: text("type").notNull(), // 'issue' | 'replenishment'
  quantity: integer("quantity").notNull(),
  performedBy: text("performed_by").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMedicineTransactionSchema = createInsertSchema(medicineTransactionsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertMedicineTransaction = z.infer<typeof insertMedicineTransactionSchema>;
export type MedicineTransaction = typeof medicineTransactionsTable.$inferSelect;
