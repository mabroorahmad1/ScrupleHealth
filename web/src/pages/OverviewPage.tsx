import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { SplitText } from "@/components/ui/SplitText";
import {
  KpiStrip,
  MovementActivity,
  MovementsTable,
  RecordMovementDialog,
  ReorderWatchlistPanel,
  useMovements,
  useMovementSummary,
  useProducts,
  type MovementType,
} from "@/features/inventory";
import {
  canRecordMovements,
  canWriteProducts,
  useActivePharmacy,
} from "@/features/pharmacies";

const WATCHLIST_ROW_LIMIT = 5;
const MOVEMENTS_ROW_LIMIT = 8;

export function OverviewPage() {
  const pharmacy = useActivePharmacy();
  const productsQuery = useProducts(pharmacy.id, { limit: 100 });
  const movementsQuery = useMovements(pharmacy.id);
  const summaryQuery = useMovementSummary(pharmacy.id, 7);

  const [movementDialogState, setMovementDialogState] = useState<{
    open: boolean;
    productId?: string;
    type: MovementType;
  }>({ open: false, type: "receipt" });

  const allowMovements = canRecordMovements(pharmacy.role);
  const allowAddProduct = canWriteProducts(pharmacy.role);

  const products = productsQuery.data ?? [];
  const watchlist = products
    .filter((p) => p.quantity_on_hand <= p.reorder_threshold)
    .sort((a, b) => a.quantity_on_hand - b.quantity_on_hand)
    .slice(0, WATCHLIST_ROW_LIMIT);

  const recentMovements = (movementsQuery.data ?? []).slice(0, MOVEMENTS_ROW_LIMIT);

  function openMovementDialog(productId?: string, type: MovementType = "receipt") {
    setMovementDialogState({ open: true, productId, type });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <SplitText
            as="h1"
            text="Overview"
            className="text-3xl font-semibold tracking-tight text-ink"
          />
          <p className="text-sm text-muted">{pharmacy.name}</p>
        </div>
        {allowMovements && products.length > 0 && (
          <Button onClick={() => openMovementDialog(undefined, "receipt")}>
            <Plus className="size-4" aria-hidden />
            Record movement
          </Button>
        )}
      </div>

      {productsQuery.isLoading && <Skeleton className="h-28 w-full" />}

      {productsQuery.isError && (
        <Panel>
          <ErrorState error={productsQuery.error} onRetry={() => productsQuery.refetch()} />
        </Panel>
      )}

      {productsQuery.data && <KpiStrip products={productsQuery.data} currency={pharmacy.currency} />}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {summaryQuery.isLoading && <Skeleton className="h-64 w-full xl:col-span-3" />}
        {summaryQuery.isError && (
          <Panel className="xl:col-span-3">
            <ErrorState error={summaryQuery.error} onRetry={() => summaryQuery.refetch()} />
          </Panel>
        )}
        {summaryQuery.data && (
          <MovementActivity summary={summaryQuery.data} className="xl:col-span-3" />
        )}

        <ReorderWatchlistPanel
          pharmacyId={pharmacy.id}
          products={productsQuery.data}
          watchlist={watchlist}
          isLoading={productsQuery.isLoading}
          isError={productsQuery.isError}
          error={productsQuery.error}
          onRetry={() => productsQuery.refetch()}
          allowAddProduct={allowAddProduct}
          allowMovements={allowMovements}
          onReceive={(productId) => openMovementDialog(productId, "receipt")}
          className="flex flex-col xl:col-span-2"
        />
      </div>

      <Panel
        title="Recent movements"
        action={
          <Link
            to={`/app/${pharmacy.id}/movements`}
            className="text-xs font-medium text-muted hover:text-ink"
          >
            View all
          </Link>
        }
      >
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

        {movementsQuery.data && recentMovements.length === 0 && (
          <EmptyState message="No stock movements recorded yet." />
        )}

        {recentMovements.length > 0 && <MovementsTable movements={recentMovements} />}
      </Panel>

      <RecordMovementDialog
        pharmacyId={pharmacy.id}
        role={pharmacy.role}
        products={products}
        defaultProductId={movementDialogState.productId}
        defaultType={movementDialogState.type}
        open={movementDialogState.open}
        onOpenChange={(open) => setMovementDialogState((prev) => ({ ...prev, open }))}
      />
    </div>
  );
}
