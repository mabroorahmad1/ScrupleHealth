import { StatusPill, type PillTone } from "@/components/ui/StatusPill";
import type { Movement, MovementType } from "@/features/inventory/inventory.schema";
import { formatCount, formatDateTime, formatSignedCount } from "@/lib/format";
import { cn } from "@/lib/cn";

const MOVEMENT_META: Record<MovementType, { label: string; tone: PillTone }> = {
  receipt: { label: "Receipt", tone: "accent" },
  return: { label: "Return", tone: "accent" },
  issue: { label: "Issue", tone: "neutral" },
  dispense: { label: "Dispense", tone: "neutral" },
  adjustment: { label: "Adjustment", tone: "warning" },
};

interface MovementsTableProps {
  movements: Movement[];
  showProduct?: boolean;
}

export function MovementsTable({ movements, showProduct = true }: MovementsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs font-medium text-muted">
            <th className="px-4 py-2.5 font-medium">Time</th>
            {showProduct && <th className="px-4 py-2.5 font-medium">Product</th>}
            <th className="px-4 py-2.5 font-medium">Type</th>
            <th className="px-4 py-2.5 font-medium text-right">Change</th>
            <th className="px-4 py-2.5 font-medium text-right">After</th>
            <th className="px-4 py-2.5 font-medium">Reason</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {movements.map((movement) => {
            const meta = MOVEMENT_META[movement.type];
            const isPositive = movement.quantity_delta > 0;

            return (
              <tr key={movement.id} className="min-h-11 transition-colors hover:bg-sunken/60">
                <td className="tabular px-4 py-2.5 whitespace-nowrap text-muted">
                  {formatDateTime(movement.created_at)}
                </td>
                {showProduct && (
                  <td className="px-4 py-2.5 font-medium text-ink">{movement.product_name}</td>
                )}
                <td className="px-4 py-2.5">
                  <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                </td>
                <td
                  className={cn(
                    "tabular px-4 py-2.5 text-right font-medium",
                    isPositive ? "text-accent-strong" : "text-ink",
                  )}
                >
                  {formatSignedCount(movement.quantity_delta)}
                </td>
                <td className="tabular px-4 py-2.5 text-right text-muted">
                  {formatCount(movement.quantity_after)}
                </td>
                <td className="px-4 py-2.5 text-muted">
                  <div>{movement.reason}</div>
                  {movement.reference_id && (
                    <div className="tabular text-xs">{movement.reference_id}</div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
