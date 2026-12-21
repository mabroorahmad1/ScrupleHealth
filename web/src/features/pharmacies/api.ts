import { apiRequest } from "@/lib/apiClient";
import {
  deactivateMemberResponseSchema,
  memberListSchema,
  memberSchema,
  pharmacyListSchema,
  pharmacySchema,
  type AddMemberValues,
  type UpdatePharmacyValues,
} from "@/features/pharmacies/pharmacies.schema";

export function fetchPharmacies() {
  return apiRequest("/pharmacies", { schema: pharmacyListSchema });
}

export function fetchPharmacy(pharmacyId: string) {
  return apiRequest(`/pharmacies/${pharmacyId}`, { schema: pharmacySchema });
}

export function updatePharmacy(pharmacyId: string, values: UpdatePharmacyValues) {
  return apiRequest(`/pharmacies/${pharmacyId}`, {
    method: "PATCH",
    body: {
      address: values.address,
      phone: values.phone?.trim() || null,
    },
    schema: pharmacySchema,
  });
}

export function fetchMembers(pharmacyId: string) {
  return apiRequest(`/pharmacies/${pharmacyId}/members`, { schema: memberListSchema });
}

export function addMember(pharmacyId: string, values: AddMemberValues) {
  return apiRequest(`/pharmacies/${pharmacyId}/members`, {
    method: "POST",
    body: {
      full_name: values.fullName,
      email: values.email,
      password: values.password,
      role: values.role,
    },
    schema: memberSchema,
  });
}

export function deactivateMember(pharmacyId: string, memberId: string) {
  return apiRequest(`/pharmacies/${pharmacyId}/members/${memberId}`, {
    method: "DELETE",
    schema: deactivateMemberResponseSchema,
  });
}
