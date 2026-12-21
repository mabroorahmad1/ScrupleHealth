import type { MovementDaySummary } from "@/features/inventory/inventory.schema";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";

const dayLabelFormat = new Intl.DateTimeFormat(undefined, { weekday: "short" });

function formatDayLabel(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return dayLabelFormat.format(new Date(year, month - 1, day));
}

interface MovementActivityProps {
  summary: MovementDaySummary[];
  className?: string;
}

/** Hero chart on deep navy (DESIGN.md "Hero card"): units in vs out over the last 7 days. */
export function MovementActivity({ summary, className }: MovementActivityProps) {
  const buckets = summary.map((entry) => ({
    key: entry.date,
    label: formatDayLabel(entry.date),
    inbound: entry.inbound,
    outbound: entry.outbound,
  }));

  const totalIn = buckets.reduce((sum, b) => sum + b.inbound, 0);
  const totalOut = buckets.reduce((sum, b) => sum + b.outbound, 0);
  const peak = Math.max(1, ...buckets.map((b) => Math.max(b.inbound, b.outbound)));
  const hasData = totalIn + totalOut > 0;

  return (
    <section
      aria-labelledby="movement-activity-title"
      className={cn(
        "relative flex min-w-0 flex-col gap-6 overflow-hidden rounded-lg bg-deep p-6 text-white shadow-card",
        "transition-[transform,box-shadow] duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full border border-white/10"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="movement-activity-title" className="text-sm font-medium text-white/70">
            Units moved
          </h2>
          <p className="text-xs text-white/50">Last {summary.length || 7} days</p>
        </div>
        <dl className="flex gap-6 text-right">
          <div>
            <dt className="flex items-center justify-end gap-1.5 text-xs text-white/60">
              <span aria-hidden className="size-2 rounded-full bg-accent-bright" />
              In
            </dt>
            <dd className="tabular text-2xl font-semibold tracking-tight">{formatCount(totalIn)}</dd>
          </div>
          <div>
            <dt className="flex items-center justify-end gap-1.5 text-xs text-white/60">
              <span aria-hidden className="size-2 rounded-full bg-white/40" />
              Out
            </dt>
            <dd className="tabular text-2xl font-semibold tracking-tight">{formatCount(totalOut)}</dd>
          </div>
        </dl>
      </div>

      {hasData ? (
        <div aria-hidden className="relative flex h-40 items-end justify-between gap-2 sm:gap-4">
          {buckets.map((bucket) => (
            <div key={bucket.key} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-32 w-full items-end justify-center gap-1">
                <div
                  className="w-full max-w-4 rounded-full bg-accent-bright"
                  style={{ height: `${Math.max(4, (bucket.inbound / peak) * 100)}%` }}
                />
                <div
                  className="w-full max-w-4 rounded-full bg-white/40"
                  style={{ height: `${Math.max(4, (bucket.outbound / peak) * 100)}%` }}
                />
              </div>
              <span className="text-[11px] text-white/60">{bucket.label}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="relative py-10 text-sm text-white/60">No movements in the last 7 days.</p>
      )}

      {hasData && (
        <table className="sr-only">
          <caption>Units in and out per day, last {summary.length || 7} days</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">In</th>
              <th scope="col">Out</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((bucket) => (
              <tr key={bucket.key}>
                <th scope="row">{bucket.label}</th>
                <td>{bucket.inbound}</td>
                <td>{bucket.outbound}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
