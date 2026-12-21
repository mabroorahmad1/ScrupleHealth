import type { PharmacyRole } from "@/types/domain";

export function canWriteProducts(role: PharmacyRole | null | undefined): boolean {
  return role === "Owner" || role === "Manager" || role === "Pharmacist";
}

export function canArchiveProducts(role: PharmacyRole | null | undefined): boolean {
  return role === "Owner" || role === "Manager";
}

export function canRecordMovements(role: PharmacyRole | null | undefined): boolean {
  return role === "Owner" || role === "Manager" || role === "Pharmacist" || role === "Technician";
}

export function canCorrectStock(role: PharmacyRole | null | undefined): boolean {
  return role === "Owner" || role === "Manager";
}

export function canManageMembers(role: PharmacyRole | null | undefined): boolean {
  return role === "Owner" || role === "Manager";
}
