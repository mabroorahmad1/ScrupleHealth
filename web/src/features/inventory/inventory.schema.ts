import { z } from "zod";

export const STRENGTH_UNITS = [
  "mg",
  "ml",
  "g",
  "mcg",
  "l",
  "%",
  "IU",
  "tablet",
  "capsule",
] as const;

export type StrengthUnit = (typeof STRENGTH_UNITS)[number];

export const productSchema = z.object({
  id: z.string(),
  pharmacy_id: z.string(),
  name: z.string(),
  sku: z.string(),
  barcode: z.string(),
  category: z.string(),
  dosage_form: z.string().nullable().optional(),
  strength: z.string().nullable().optional(),
  unit_price: z.number(),
  quantity_on_hand: z.number().int(),
  reorder_threshold: z.number().int(),
  is_deleted: z.boolean().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const productListSchema = z.array(productSchema);

export const createProductSchema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(150),
  sku: z.string().trim().min(3, "At least 3 characters").max(60),
  barcode: z.string().trim().min(3, "At least 3 characters").max(60),
  category: z.string().trim().min(1, "Enter a category").max(60),
  dosage_form: z.string().trim().max(50).optional(),
  strength: z.string().trim().max(50).optional(),
  unit_price: z.number({ error: "Enter a unit price" }).min(0, "Cannot be negative"),
  initial_quantity: z
    .number({ error: "Enter initial stock" })
    .int("Whole units only")
    .min(0, "Cannot be negative"),
  reorder_threshold: z.number({ error: "Enter a reorder threshold" }).int("Whole units only").min(0, "Cannot be negative"),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(150),
  category: z.string().trim().min(1, "Enter a category").max(60),
  dosage_form: z.string().trim().max(50).optional(),
  strength: z.string().trim().max(50).optional(),
  unit_price: z.number({ error: "Enter a unit price" }).min(0, "Cannot be negative"),
  reorder_threshold: z
    .number({ error: "Enter a reorder threshold" })
    .int("Whole units only")
    .min(0, "Cannot be negative"),
});

export const archiveProductResponseSchema = z.object({
  success: z.boolean(),
  id: z.string(),
  archived_at: z.string(),
});

export const movementTypeSchema = z.enum(["receipt", "issue", "return", "adjustment", "dispense"]);
export const adjustmentDirectionSchema = z.enum(["increase", "decrease"]);

export const movementSchema = z.object({
  id: z.string(),
  pharmacy_id: z.string(),
  product_id: z.string(),
  product_name: z.string(),
  type: movementTypeSchema,
  quantity_delta: z.number().int(),
  quantity_after: z.number().int(),
  reason: z.string(),
  reference_id: z.string().nullable().optional(),
  created_by_user_id: z.string(),
  created_at: z.string(),
});

export const movementListSchema = z.array(movementSchema);

export const movementDaySummarySchema = z.object({
  date: z.string(),
  inbound: z.number().int(),
  outbound: z.number().int(),
});

export const movementDaySummaryListSchema = z.array(movementDaySummarySchema);

export const createMovementSchema = z.object({
  product_id: z.string().min(1, "Select a product"),
  type: movementTypeSchema,
  quantity: z.number({ error: "Enter a quantity" }).int("Whole units only").positive("Must be greater than 0"),
  direction: adjustmentDirectionSchema.optional(),
  reason: z.string().trim().min(3, "At least 3 characters").max(200),
  reference_id: z.string().trim().max(100).optional(),
});

export type Product = z.infer<typeof productSchema>;
export type CreateProductValues = z.infer<typeof createProductSchema>;
export type UpdateProductValues = z.infer<typeof updateProductSchema>;
export type MovementType = z.infer<typeof movementTypeSchema>;
export type AdjustmentDirection = z.infer<typeof adjustmentDirectionSchema>;
export type Movement = z.infer<typeof movementSchema>;
export type MovementDaySummary = z.infer<typeof movementDaySummarySchema>;
export type CreateMovementValues = z.infer<typeof createMovementSchema>;
