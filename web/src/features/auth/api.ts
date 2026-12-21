import { apiRequest } from "@/lib/apiClient";
import { saveSession } from "@/features/auth/session";
import {
  messageResponseSchema,
  tokenResponseSchema,
  userSchema,
  type ChangePasswordValues,
  type LoginValues,
  type RegisterPharmacyValues,
} from "@/features/auth/auth.schema";

export async function logIn(values: LoginValues): Promise<string> {
  const { access_token, pharmacy_id } = await apiRequest("/auth/login", {
    method: "POST",
    body: values,
    schema: tokenResponseSchema,
  });
  saveSession(access_token, pharmacy_id);
  return pharmacy_id;
}

export async function registerPharmacy(values: RegisterPharmacyValues): Promise<string> {
  const { access_token, pharmacy_id } = await apiRequest("/auth/register-pharmacy", {
    method: "POST",
    body: {
      pharmacy_name: values.pharmacyName,
      license_number: values.licenseNumber,
      country: values.country,
      address: values.address,
      phone: values.phone || null,
      full_name: values.fullName,
      email: values.email,
      password: values.password,
    },
    schema: tokenResponseSchema,
  });
  saveSession(access_token, pharmacy_id);
  return pharmacy_id;
}

export function fetchCurrentUser() {
  return apiRequest("/auth/me", { schema: userSchema });
}

export function changePassword(values: ChangePasswordValues) {
  return apiRequest("/auth/change-password", {
    method: "POST",
    body: {
      current_password: values.currentPassword,
      new_password: values.newPassword,
    },
    schema: messageResponseSchema,
  });
}
