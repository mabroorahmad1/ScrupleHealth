export type PharmacyRole = "Owner" | "Manager" | "Pharmacist" | "Technician";
export type StaffRole = "Manager" | "Pharmacist" | "Technician";
export type MovementType = "receipt" | "issue" | "return" | "adjustment" | "dispense";
export type AdjustmentDirection = "increase" | "decrease";

export interface Pharmacy {
  id: string;
  name: string;
  license_number: string;
  country?: string | null;
  currency: string;
  address?: string | null;
  phone?: string | null;
  role?: PharmacyRole | null;
  created_at: string;
}

export interface Member {
  id: string;
  user_id: string;
  pharmacy_id: string;
  email: string;
  full_name: string;
  role: PharmacyRole;
  created_at: string;
}

export interface Product {
  id: string;
  pharmacy_id: string;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  dosage_form?: string | null;
  strength?: string | null;
  unit_price: number;
  quantity_on_hand: number;
  reorder_threshold: number;
  is_deleted?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Movement {
  id: string;
  pharmacy_id: string;
  product_id: string;
  product_name: string;
  type: MovementType;
  quantity_delta: number;
  quantity_after: number;
  reason: string;
  reference_id?: string | null;
  created_by_user_id: string;
  created_at: string;
}
