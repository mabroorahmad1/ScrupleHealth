import { apiRequest } from "@/lib/apiClient";
import {
  archiveProductResponseSchema,
  movementDaySummaryListSchema,
  movementListSchema,
  movementSchema,
  productListSchema,
  productSchema,
  type CreateMovementValues,
  type CreateProductValues,
  type UpdateProductValues,
} from "@/features/inventory/inventory.schema";

export interface ProductFilterParams {
  q?: string;
  category?: string;
  limit?: number;
}

export function fetchProducts(pharmacyId: string, params: ProductFilterParams = {}) {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.category) search.set("category", params.category);
  if (params.limit) search.set("limit", String(params.limit));
  const queryString = search.toString();
  const suffix = queryString ? `?${queryString}` : "";
  return apiRequest(`/pharmacies/${pharmacyId}/products${suffix}`, { schema: productListSchema });
}

export function createProduct(pharmacyId: string, values: CreateProductValues) {
  return apiRequest(`/pharmacies/${pharmacyId}/products`, {
    method: "POST",
    body: {
      name: values.name,
      sku: values.sku,
      barcode: values.barcode,
      category: values.category,
      dosage_form: values.dosage_form || null,
      strength: values.strength || null,
      unit_price: values.unit_price,
      initial_quantity: values.initial_quantity,
      reorder_threshold: values.reorder_threshold,
    },
    schema: productSchema,
  });
}

export function updateProduct(
  pharmacyId: string,
  productId: string,
  values: UpdateProductValues,
) {
  return apiRequest(`/pharmacies/${pharmacyId}/products/${productId}`, {
    method: "PATCH",
    body: {
      name: values.name,
      category: values.category,
      dosage_form: values.dosage_form || null,
      strength: values.strength || null,
      unit_price: values.unit_price,
      reorder_threshold: values.reorder_threshold,
    },
    schema: productSchema,
  });
}

export function archiveProduct(pharmacyId: string, productId: string) {
  return apiRequest(`/pharmacies/${pharmacyId}/products/${productId}`, {
    method: "DELETE",
    schema: archiveProductResponseSchema,
  });
}

export function fetchMovements(pharmacyId: string, productId?: string) {
  const suffix = productId ? `?product_id=${encodeURIComponent(productId)}` : "";
  return apiRequest(`/pharmacies/${pharmacyId}/inventory/movements${suffix}`, {
    schema: movementListSchema,
  });
}

export function fetchMovementSummary(pharmacyId: string, days = 7) {
  return apiRequest(`/pharmacies/${pharmacyId}/inventory/movements/summary?days=${days}`, {
    schema: movementDaySummaryListSchema,
  });
}

export function recordMovement(
  pharmacyId: string,
  values: CreateMovementValues,
  idempotencyKey: string,
) {
  return apiRequest(`/pharmacies/${pharmacyId}/inventory/movements`, {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: {
      product_id: values.product_id,
      type: values.type,
      quantity: values.quantity,
      direction: values.type === "adjustment" ? (values.direction ?? "decrease") : null,
      reason: values.reason,
      reference_id: values.reference_id || null,
    },
    schema: movementSchema,
  });
}
