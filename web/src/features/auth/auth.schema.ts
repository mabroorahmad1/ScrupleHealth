import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const registerPharmacySchema = z
  .object({
    pharmacyName: z.string().trim().min(2, "At least 2 characters").max(120),
    licenseNumber: z.string().trim().min(3, "At least 3 characters").max(60),
    country: z.string().trim().min(2, "Select a country").max(100),
    address: z.string().trim().min(3, "Enter pharmacy address").max(200),
    phone: z.string().trim().max(40).optional(),
    fullName: z.string().trim().min(2, "At least 2 characters").max(100),
    email: z.email("Enter a valid email"),
    password: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const tokenResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.string(),
  pharmacy_id: z.string(),
});

export const userSchema = z.object({
  id: z.string(),
  pharmacy_id: z.string(),
  email: z.string(),
  full_name: z.string(),
  role: z.string().nullable().optional(),
  created_at: z.string(),
});

export const messageResponseSchema = z.object({
  success: z.boolean(),
  detail: z.string(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterPharmacyValues = z.infer<typeof registerPharmacySchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type User = z.infer<typeof userSchema>;
