import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusPill } from "@/components/ui/StatusPill";
import type { Product } from "@/features/inventory/inventory.schema";
import { formatCount } from "@/lib/format";

interface ReorderWatchlistPanelProps {
  pharmacyId: string;
  products: Product[] | undefined;
  watchlist: Product[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  allowAddProduct: boolean;
  allowMovements: boolean;
  onReceive: (productId: string) => void;
  className?: string;
}

export function ReorderWatchlistPanel({
  pharmacyId,
  products,
  watchlist,
  isLoading,
  isError,
  error,
  onRetry,
  allowAddProduct,
  allowMovements,
  onReceive,
  className,
}: ReorderWatchlistPanelProps) {
  return (
    <Panel
      title="Reorder watchlist"
      className={className}
      action={
        <Link
          to={`/app/${pharmacyId}/inventory`}
          className="text-xs font-medium text-muted hover:text-ink"
        >
          View all
        </Link>
      }
    >
      {isLoading && (
        <div className="flex flex-col gap-2 p-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}

      {isError && <ErrorState error={error} onRetry={onRetry} />}

      {products && products.length === 0 && (
        <EmptyState
          message="No products in inventory yet."
          action={
            allowAddProduct ? (
              <Link
                to={`/app/${pharmacyId}/inventory`}
                className="inline-flex h-8 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-medium text-ink hover:bg-sunken"
              >
                Go to inventory
              </Link>
            ) : undefined
          }
        />
      )}

      {products && products.length > 0 && watchlist.length === 0 && (
        <EmptyState message="All products are above their reorder threshold." />
      )}

      {watchlist.length > 0 && (
        <ul className="divide-y divide-line">
          {watchlist.map((product) => {
            const isZero = product.quantity_on_hand === 0;
            return (
              <li
                key={product.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-sunken/60"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{product.name}</p>
                  <p className="tabular text-xs text-muted">
                    {formatCount(product.quantity_on_hand)} of {formatCount(product.reorder_threshold)} min
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <StatusPill tone={isZero ? "danger" : "warning"}>
                    {isZero ? "Out" : "Low"}
                  </StatusPill>
                  {allowMovements && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onReceive(product.id)}
                    >
                      Receive
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
