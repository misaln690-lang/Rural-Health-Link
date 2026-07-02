import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bedsTable = pgTable("beds", {
  id: serial("id").primaryKey(),
  bedNumber: text("bed_number").notNull(),
  ward: text("ward").notNull(),
  status: text("status").notNull().default("available"), // 'available' | 'occupied' | 'reserved' | 'maintenance'
  patientId: integer("patient_id"),
  patientName: text("patient_name"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBedSchema = createInsertSchema(bedsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBed = z.infer<typeof insertBedSchema>;
export type Bed = typeof bedsTable.$inferSelect;
