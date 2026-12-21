import type { Product } from "@/features/inventory/inventory.schema";
import { formatCount, formatMoney } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CountUp } from "@/components/ui/CountUp";

interface KpiStripProps {
  products: Product[];
  currency?: string;
}

type MetricTone = "ink" | "warning" | "danger";

interface Metric {
  label: string;
  rawNumber: number;
  formatter: (v: number) => string;
  tone: MetricTone;
  highlight?: boolean;
}

export function KpiStrip({ products, currency }: KpiStripProps) {
  const stockValue = products.reduce((sum, p) => sum + p.quantity_on_hand * p.unit_price, 0);
  const activeSkus = products.length;
  const belowReorder = products.filter(
    (p) => p.quantity_on_hand > 0 && p.quantity_on_hand <= p.reorder_threshold,
  ).length;
  const outOfStock = products.filter((p) => p.quantity_on_hand === 0).length;

  const metrics: Metric[] = [
    {
      label: "Stock value",
      rawNumber: stockValue,
      formatter: (v) => formatMoney(v, currency),
      tone: "ink",
      highlight: true,
    },
    { label: "Active SKUs", rawNumber: activeSkus, formatter: formatCount, tone: "ink" },
    {
      label: "Below reorder",
      rawNumber: belowReorder,
      formatter: formatCount,
      tone: belowReorder > 0 ? "warning" : "ink",
    },
    {
      label: "Out of stock",
      rawNumber: outOfStock,
      formatter: formatCount,
      tone: outOfStock > 0 ? "danger" : "ink",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className={cn(
            "flex min-w-0 flex-col justify-between gap-4 overflow-hidden rounded-lg border p-4 sm:gap-6 sm:p-5",
            "shadow-card transition-[transform,box-shadow,border-color] duration-150 ease-[var(--ease-out)]",
            "hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:hover:translate-y-0",
            metric.highlight
              ? "border-transparent bg-accent text-on-accent"
              : "border-line bg-surface hover:border-line-strong",
          )}
        >
          <span className={cn("truncate text-xs font-medium", metric.highlight ? "text-on-accent/80" : "text-muted")}>
            {metric.label}
          </span>
          <span
            className={cn(
              "break-words text-xl font-semibold tracking-tight sm:text-2xl xl:text-3xl",
              metric.highlight && "text-on-accent",
              !metric.highlight && metric.tone === "warning" && "text-warning",
              !metric.highlight && metric.tone === "danger" && "text-danger",
              !metric.highlight && metric.tone === "ink" && "text-ink",
            )}
          >
            <CountUp to={metric.rawNumber} duration={600} formatter={metric.formatter} />
          </span>
        </div>
      ))}
    </div>
  );
}
