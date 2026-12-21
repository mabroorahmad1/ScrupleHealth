import { z } from "zod";

export const pharmacyRoleSchema = z.enum(["Owner", "Manager", "Pharmacist", "Technician"]);
export type PharmacyRole = z.infer<typeof pharmacyRoleSchema>;

export const staffRoleSchema = z.enum(["Manager", "Pharmacist", "Technician"]);
export type StaffRole = z.infer<typeof staffRoleSchema>;

export const pharmacySchema = z.object({
  id: z.string(),
  name: z.string(),
  license_number: z.string(),
  country: z.string().nullable().optional(),
  currency: z.string().default("USD"),
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  role: pharmacyRoleSchema.nullable().optional(),
  created_at: z.string(),
});

export const pharmacyListSchema = z.array(pharmacySchema);

export const memberSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  pharmacy_id: z.string(),
  email: z.string(),
  full_name: z.string(),
  role: pharmacyRoleSchema,
  created_at: z.string(),
});

export const memberListSchema = z.array(memberSchema);

export const deactivateMemberResponseSchema = z.object({
  success: z.boolean(),
  id: z.string(),
  deactivated_at: z.string(),
});

export const addMemberSchema = z
  .object({
    fullName: z.string().trim().min(2, "At least 2 characters").max(100),
    email: z.email("Enter a valid email"),
    password: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm password"),
    role: staffRoleSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const updatePharmacySchema = z.object({
  address: z.string().trim().min(3, "At least 3 characters").max(200),
  phone: z.string().trim().max(40).optional(),
});

export type Pharmacy = z.infer<typeof pharmacySchema>;
export type Member = z.infer<typeof memberSchema>;
export type AddMemberValues = z.infer<typeof addMemberSchema>;
export type UpdatePharmacyValues = z.infer<typeof updatePharmacySchema>;

export {
  canArchiveProducts,
  canCorrectStock,
  canManageMembers,
  canRecordMovements,
  canWriteProducts,
} from "@/lib/permissions";
