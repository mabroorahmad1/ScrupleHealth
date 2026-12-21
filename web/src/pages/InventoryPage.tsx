import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { SplitText } from "@/components/ui/SplitText";
import {
  CreateProductDialog,
  EditProductDialog,
  InventoryFilterBar,
  ProductsTable,
  RecordMovementDialog,
  useArchiveProduct,
  useProducts,
  type Product,
  type StockStatusFilter,
} from "@/features/inventory";
import {
  canRecordMovements,
  canWriteProducts,
  useActivePharmacy,
} from "@/features/pharmacies";
import { describeError } from "@/lib/apiClient";
import { notify } from "@/lib/notify";

function matchesStockStatus(product: Product, status: StockStatusFilter): boolean {
  if (status === "all") return true;
  if (status === "out_of_stock") return product.quantity_on_hand === 0;
  if (status === "low_stock") {
    return product.quantity_on_hand > 0 && product.quantity_on_hand <= product.reorder_threshold;
  }
  return product.quantity_on_hand > product.reorder_threshold;
}

export function InventoryPage() {
  const pharmacy = useActivePharmacy();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [stockStatus, setStockStatus] = useState<StockStatusFilter>("all");

  const [addProductOpen, setAddProductOpen] = useState(false);
  const [movementDialogState, setMovementDialogState] = useState<{
    open: boolean;
    productId?: string;
  }>({ open: false });
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Product | null>(null);

  const productsQuery = useProducts(pharmacy.id, {
    q: searchTerm.trim() || undefined,
    category: selectedCategory || undefined,
    limit: 100,
  });
  const archiveMutation = useArchiveProduct(pharmacy.id);

  const allProducts = productsQuery.data ?? [];
  const filteredProducts = useMemo(
    () => (productsQuery.data ?? []).filter((product) => matchesStockStatus(product, stockStatus)),
    [productsQuery.data, stockStatus],
  );
  const categories = useMemo(
    () => Array.from(new Set((productsQuery.data ?? []).map((p) => p.category))).sort(),
    [productsQuery.data],
  );

  const allowWrite = canWriteProducts(pharmacy.role);
  const allowMove = canRecordMovements(pharmacy.role);
  const hasActiveFilter = Boolean(searchTerm || selectedCategory || stockStatus !== "all");

  async function confirmArchive() {
    if (!archiveTarget) return;
    try {
      await archiveMutation.mutateAsync(archiveTarget.id);
      notify.success("Product archived");
      setArchiveTarget(null);
    } catch (error) {
      notify.error(describeError(error));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SplitText
          as="h1"
          text="Inventory"
          className="text-3xl font-semibold tracking-tight text-ink"
        />
        <div className="flex flex-wrap items-center gap-2">
          {allowMove && allProducts.length > 0 && (
            <Button
              variant={allowWrite ? "secondary" : "primary"}
              onClick={() => setMovementDialogState({ open: true })}
            >
              Record movement
            </Button>
          )}
          {allowWrite && (
            <Button onClick={() => setAddProductOpen(true)}>
              <Plus className="size-4" aria-hidden />
              Add product
            </Button>
          )}
        </div>
      </div>

      <InventoryFilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        categories={categories}
        stockStatus={stockStatus}
        onStockStatusChange={setStockStatus}
      />

      <Panel>
        {productsQuery.isLoading && (
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}

        {productsQuery.isError && (
          <ErrorState error={productsQuery.error} onRetry={() => productsQuery.refetch()} />
        )}

        {productsQuery.data && filteredProducts.length === 0 && (
          <EmptyState
            message={
              hasActiveFilter
                ? "No products match the current filter."
                : "No products added to this pharmacy yet."
            }
            action={
              !hasActiveFilter && allowWrite ? (
                <Button onClick={() => setAddProductOpen(true)}>Add first product</Button>
              ) : undefined
            }
          />
        )}

        {filteredProducts.length > 0 && (
          <ProductsTable
            products={filteredProducts}
            role={pharmacy.role}
            currency={pharmacy.currency}
            onMoveStock={(product) =>
              setMovementDialogState({ open: true, productId: product.id })
            }
            onEdit={(product) => setEditTarget(product)}
            onArchive={(product) => setArchiveTarget(product)}
          />
        )}
      </Panel>

      <CreateProductDialog
        pharmacyId={pharmacy.id}
        open={addProductOpen}
        onOpenChange={setAddProductOpen}
      />

      <EditProductDialog
        pharmacyId={pharmacy.id}
        product={editTarget}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      />

      <RecordMovementDialog
        pharmacyId={pharmacy.id}
        role={pharmacy.role}
        products={allProducts}
        defaultProductId={movementDialogState.productId}
        open={movementDialogState.open}
        onOpenChange={(open) => setMovementDialogState((prev) => ({ ...prev, open }))}
      />

      <Dialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        title="Archive product"
        description={
          archiveTarget
            ? `Archive "${archiveTarget.name}" (${archiveTarget.sku})? Historical stock movements remain in the ledger.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <Button variant="secondary" onClick={() => setArchiveTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            isLoading={archiveMutation.isPending}
            onClick={confirmArchive}
          >
            Archive product
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
