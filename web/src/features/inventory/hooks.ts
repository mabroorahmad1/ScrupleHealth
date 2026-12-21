import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  archiveProduct,
  createProduct,
  fetchMovements,
  fetchMovementSummary,
  fetchProducts,
  recordMovement,
  updateProduct,
  type ProductFilterParams,
} from "@/features/inventory/api";
import type {
  CreateMovementValues,
  CreateProductValues,
  UpdateProductValues,
} from "@/features/inventory/inventory.schema";

export const INVENTORY_KEYS = {
  products: (pharmacyId: string, params: ProductFilterParams = {}) =>
    ["pharmacies", pharmacyId, "products", params] as const,
  productsRoot: (pharmacyId: string) => ["pharmacies", pharmacyId, "products"] as const,
  movements: (pharmacyId: string, productId?: string) =>
    ["pharmacies", pharmacyId, "movements", productId ?? "all"] as const,
  movementsRoot: (pharmacyId: string) => ["pharmacies", pharmacyId, "movements"] as const,
};

export function useProducts(pharmacyId: string, params: ProductFilterParams = {}) {
  return useQuery({
    queryKey: INVENTORY_KEYS.products(pharmacyId, params),
    queryFn: () => fetchProducts(pharmacyId, params),
  });
}

export function useMovements(pharmacyId: string, productId?: string) {
  return useQuery({
    queryKey: INVENTORY_KEYS.movements(pharmacyId, productId),
    queryFn: () => fetchMovements(pharmacyId, productId),
  });
}

export function useMovementSummary(pharmacyId: string, days = 7) {
  return useQuery({
    queryKey: [...INVENTORY_KEYS.movementsRoot(pharmacyId), "summary", days] as const,
    queryFn: () => fetchMovementSummary(pharmacyId, days),
  });
}

export function useCreateProduct(pharmacyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: CreateProductValues) => createProduct(pharmacyId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVENTORY_KEYS.productsRoot(pharmacyId) });
      queryClient.invalidateQueries({ queryKey: INVENTORY_KEYS.movementsRoot(pharmacyId) });
    },
  });
}

export function useUpdateProduct(pharmacyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, values }: { productId: string; values: UpdateProductValues }) =>
      updateProduct(pharmacyId, productId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVENTORY_KEYS.productsRoot(pharmacyId) });
      queryClient.invalidateQueries({ queryKey: INVENTORY_KEYS.movementsRoot(pharmacyId) });
    },
  });
}

export function useArchiveProduct(pharmacyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) => archiveProduct(pharmacyId, productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVENTORY_KEYS.productsRoot(pharmacyId) });
      queryClient.invalidateQueries({ queryKey: INVENTORY_KEYS.movementsRoot(pharmacyId) });
    },
  });
}

export function useRecordMovement(pharmacyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ values, idempotencyKey }: { values: CreateMovementValues; idempotencyKey: string }) =>
      recordMovement(pharmacyId, values, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INVENTORY_KEYS.productsRoot(pharmacyId) });
      queryClient.invalidateQueries({ queryKey: INVENTORY_KEYS.movementsRoot(pharmacyId) });
    },
  });
}
