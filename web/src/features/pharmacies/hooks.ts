import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addMember,
  deactivateMember,
  fetchMembers,
  fetchPharmacies,
  fetchPharmacy,
  updatePharmacy,
} from "@/features/pharmacies/api";
import type {
  AddMemberValues,
  UpdatePharmacyValues,
} from "@/features/pharmacies/pharmacies.schema";

export const PHARMACY_KEYS = {
  all: ["pharmacies"] as const,
  detail: (pharmacyId: string) => ["pharmacies", pharmacyId] as const,
  members: (pharmacyId: string) => ["pharmacies", pharmacyId, "members"] as const,
};

export function usePharmacies(enabled = true) {
  return useQuery({
    queryKey: PHARMACY_KEYS.all,
    queryFn: fetchPharmacies,
    enabled,
  });
}

export function usePharmacy(pharmacyId: string) {
  return useQuery({
    queryKey: PHARMACY_KEYS.detail(pharmacyId),
    queryFn: () => fetchPharmacy(pharmacyId),
    retry: false,
  });
}

export function useMembers(pharmacyId: string) {
  return useQuery({
    queryKey: PHARMACY_KEYS.members(pharmacyId),
    queryFn: () => fetchMembers(pharmacyId),
  });
}

export function useAddMember(pharmacyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: AddMemberValues) => addMember(pharmacyId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PHARMACY_KEYS.members(pharmacyId) });
    },
  });
}

export function useDeactivateMember(pharmacyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) => deactivateMember(pharmacyId, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PHARMACY_KEYS.members(pharmacyId) });
    },
  });
}

export function useUpdatePharmacy(pharmacyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: UpdatePharmacyValues) => updatePharmacy(pharmacyId, values),
    onSuccess: (updated) => {
      queryClient.setQueryData(PHARMACY_KEYS.detail(pharmacyId), updated);
      queryClient.invalidateQueries({ queryKey: PHARMACY_KEYS.all });
    },
  });
}
