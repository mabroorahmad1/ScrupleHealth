import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Panel } from "@/components/ui/Panel";
import { SelectControl } from "@/components/ui/SelectControl";
import { Skeleton } from "@/components/ui/Skeleton";
import { SplitText } from "@/components/ui/SplitText";
import {
  MovementsTable,
  RecordMovementDialog,
  useMovements,
  useProducts,
} from "@/features/inventory";
import { canRecordMovements, useActivePharmacy } from "@/features/pharmacies";

export function MovementsPage() {
  const pharmacy = useActivePharmacy();
  const [selectedProductId, setSelectedProductId] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const productsQuery = useProducts(pharmacy.id, { limit: 100 });
  const movementsQuery = useMovements(pharmacy.id, selectedProductId || undefined);

  const products = productsQuery.data ?? [];
  const movements = movementsQuery.data ?? [];
  const allowMovements = canRecordMovements(pharmacy.role);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SplitText
          as="h1"
          text="Stock ledger"
          className="text-3xl font-semibold tracking-tight text-ink"
        />
        {allowMovements && products.length > 0 && (
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="size-4" aria-hidden />
            Record movement
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SelectControl
          aria-label="Filter by product"
          value={selectedProductId}
          onChange={(e) => setSelectedProductId(e.target.value)}
          wrapperClassName="w-full sm:max-w-xs"
        >
          <option value="">All products</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name} ({product.sku})
            </option>
          ))}
        </SelectControl>
      </div>

      <Panel>
        {movementsQuery.isLoading && (
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}

        {movementsQuery.isError && (
          <ErrorState error={movementsQuery.error} onRetry={() => movementsQuery.refetch()} />
        )}

        {movementsQuery.data && movements.length === 0 && (
          <EmptyState
            message={
              selectedProductId
                ? "No movements recorded for this product."
                : "No stock movements recorded yet."
            }
          />
        )}

        {movements.length > 0 && (
          <MovementsTable movements={movements} showProduct={!selectedProductId} />
        )}
      </Panel>

      <RecordMovementDialog
        pharmacyId={pharmacy.id}
        role={pharmacy.role}
        products={products}
        defaultProductId={selectedProductId || undefined}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </div>
  );
}
