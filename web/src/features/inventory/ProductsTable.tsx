import { Button } from "@/components/ui/Button";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";
import type { Product } from "@/features/inventory/inventory.schema";
import {
  canArchiveProducts,
  canRecordMovements,
  canWriteProducts,
} from "@/lib/permissions";
import type { PharmacyRole } from "@/types/domain";
import { formatCount, formatMoney } from "@/lib/format";

interface ProductsTableProps {
  products: Product[];
  role: PharmacyRole | null | undefined;
  currency?: string;
  onMoveStock?: (product: Product) => void;
  onEdit?: (product: Product) => void;
  onArchive?: (product: Product) => void;
}

function getStockStatus(product: Product): { label: string; tone: PillTone } {
  if (product.quantity_on_hand === 0) {
    return { label: "Out of stock", tone: "danger" };
  }
  if (product.quantity_on_hand <= product.reorder_threshold) {
    return { label: "Low stock", tone: "warning" };
  }
  return { label: "In stock", tone: "neutral" };
}

export function ProductsTable({
  products,
  role,
  currency,
  onMoveStock,
  onEdit,
  onArchive,
}: ProductsTableProps) {
  const showMove = canRecordMovements(role) && onMoveStock !== undefined;
  const showEdit = canWriteProducts(role) && onEdit !== undefined;
  const showArchive = canArchiveProducts(role) && onArchive !== undefined;
  const showActions = showMove || showEdit || showArchive;

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs font-medium text-muted">
            <th className="px-4 py-2.5 font-medium">Product</th>
            <th className="px-4 py-2.5 font-medium">SKU / Barcode</th>
            <th className="px-4 py-2.5 font-medium">Category</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
            <th className="px-4 py-2.5 font-medium text-right">On hand</th>
            <th className="px-4 py-2.5 font-medium text-right">Reorder at</th>
            <th className="px-4 py-2.5 font-medium text-right">Unit price</th>
            <th className="px-4 py-2.5 font-medium text-right">Stock value</th>
            {showActions && <th className="px-4 py-2.5 font-medium text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {products.map((product) => {
            const status = getStockStatus(product);
            const metaParts = [product.dosage_form, product.strength].filter(Boolean);
            const lineTotal = product.quantity_on_hand * product.unit_price;

            return (
              <tr key={product.id} className="min-h-11 transition-colors hover:bg-sunken/60">
                <td className="px-4 py-2.5">
                  <div className="font-medium text-ink">{product.name}</div>
                  {metaParts.length > 0 && (
                    <div className="text-xs text-muted">{metaParts.join(" · ")}</div>
                  )}
                </td>
                <td className="tabular px-4 py-2.5 text-xs text-muted">
                  <div>{product.sku}</div>
                  <div>{product.barcode}</div>
                </td>
                <td className="px-4 py-2.5 text-muted">{product.category}</td>
                <td className="px-4 py-2.5">
                  <StatusPill tone={status.tone}>{status.label}</StatusPill>
                </td>
                <td className="tabular px-4 py-2.5 text-right font-medium text-ink">
                  {formatCount(product.quantity_on_hand)}
                </td>
                <td className="tabular px-4 py-2.5 text-right text-muted">
                  {formatCount(product.reorder_threshold)}
                </td>
                <td className="tabular px-4 py-2.5 text-right text-muted">
                  {formatMoney(product.unit_price, currency)}
                </td>
                <td className="tabular px-4 py-2.5 text-right font-medium text-ink">
                  {formatMoney(lineTotal, currency)}
                </td>
                {showActions && (
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {showMove && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onMoveStock(product)}
                        >
                          Move stock
                        </Button>
                      )}
                      {showEdit && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(product)}
                        >
                          Edit
                        </Button>
                      )}
                      {showArchive && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onArchive(product)}
                          className="text-danger hover:bg-danger-soft"
                        >
                          Archive
                        </Button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
