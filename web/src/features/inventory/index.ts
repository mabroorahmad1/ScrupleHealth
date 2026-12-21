export { CreateProductDialog } from "@/features/inventory/CreateProductDialog";
export { EditProductDialog } from "@/features/inventory/EditProductDialog";
export {
  useArchiveProduct,
  useCreateProduct,
  useMovements,
  useMovementSummary,
  useProducts,
  useRecordMovement,
  useUpdateProduct,
} from "@/features/inventory/hooks";
export {
  type Movement,
  type MovementType,
  type Product,
} from "@/features/inventory/inventory.schema";
export {
  InventoryFilterBar,
  type StockStatusFilter,
} from "@/features/inventory/InventoryFilterBar";
export { KpiStrip } from "@/features/inventory/KpiStrip";
export { MovementActivity } from "@/features/inventory/MovementActivity";
export { MovementsTable } from "@/features/inventory/MovementsTable";
export { ProductsTable } from "@/features/inventory/ProductsTable";
export { RecordMovementDialog } from "@/features/inventory/RecordMovementDialog";
export { ReorderWatchlistPanel } from "@/features/inventory/ReorderWatchlistPanel";
