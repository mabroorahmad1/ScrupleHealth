import { useOutletContext } from "react-router-dom";
import type { Pharmacy } from "@/features/pharmacies/pharmacies.schema";

export interface PharmacyOutletContext {
  pharmacy: Pharmacy;
}

export function useActivePharmacy(): Pharmacy {
  return useOutletContext<PharmacyOutletContext>().pharmacy;
}
