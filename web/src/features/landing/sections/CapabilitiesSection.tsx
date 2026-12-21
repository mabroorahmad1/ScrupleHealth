import { Bell, Box, Pill, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";
import { CatalogIllustration } from "@/features/landing/sections/CatalogIllustration";
import { FeatureCard } from "@/features/landing/sections/FeatureCard";
import { TeamShieldIllustration } from "@/features/landing/sections/TeamShieldIllustration";
import { cn } from "@/lib/cn";

interface LedgerPreviewRow {
  product: string;
  label: "Receipt" | "Dispense" | "Adjustment";
  delta: string;
  tone: PillTone;
  positive: boolean;
}

const LEDGER_PREVIEW: LedgerPreviewRow[] = [
  {
    product: "Amoxicillin 500mg",
    label: "Receipt",
    delta: "+24",
    tone: "accent",
    positive: true,
  },
  {
    product: "Paracetamol 500mg",
    label: "Dispense",
    delta: "-2",
    tone: "neutral",
    positive: false,
  },
  {
    product: "Cetirizine 50ml",
    label: "Adjustment",
    delta: "+5",
    tone: "accent",
    positive: true,
  },
];

const WATCHLIST_PREVIEW = [
  {
    name: "Ibuprofen 400mg",
    status: "Out of stock",
    tone: "danger" as const,
    count: "0 / 10",
    fillClass: "w-[22%] bg-accent",
  },
  {
    name: "Amoxicillin 500mg",
    status: "Low stock",
    tone: "warning" as const,
    count: "4 / 20",
    fillClass: "w-[36%] bg-accent",
  },
  {
    name: "Paracetamol 500mg",
    status: "In stock",
    tone: "neutral" as const,
    count: "48 / 15",
    fillClass: "w-[72%] bg-accent",
  },
];

export function CapabilitiesSection() {
  return (
    <section id="features" className="relative overflow-hidden border-b border-line bg-sunken/60 py-16 sm:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-accent-soft/55"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-16 -right-28 size-80 rounded-full bg-accent-soft/45"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto flex max-w-md items-center justify-center gap-4">
              <span className="h-px flex-1 bg-line" aria-hidden />
              <span className="inline-flex h-7 items-center rounded-full bg-accent-soft px-4 text-xs font-medium text-accent-strong">
                Capabilities
              </span>
              <span className="h-px flex-1 bg-line" aria-hidden />
            </div>

            <h2 className="font-heading mt-5 text-2xl font-semibold tracking-tight text-balance text-ink sm:text-4xl lg:text-[2.65rem]">
              Built around daily <span className="text-accent">pharmacy inventory</span> work.
            </h2>

            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              Track every movement, structure your catalog, catch low stock early, and scope staff
              access across your pharmacy.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:mt-14 sm:gap-6 lg:grid-cols-2">
          <Reveal delayMs={40}>
            <FeatureCard
              icon={Box}
              title="Complete Stock Movement History"
              description="Track every receipt, dispense, return, and adjustment."
            >
              <div className="flex flex-col divide-y divide-line rounded-xl border border-line bg-ground/80 p-2 sm:p-2.5">
                {LEDGER_PREVIEW.map((entry) => (
                  <div
                    key={`${entry.label}-${entry.product}`}
                    className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 rounded-lg px-2.5 py-2.5 text-xs transition-colors duration-[var(--duration-fast)] hover:bg-surface"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <StatusPill tone={entry.tone}>{entry.label}</StatusPill>
                      <span className="truncate font-medium text-ink">{entry.product}</span>
                    </div>
                    <span
                      className={cn(
                        "tabular shrink-0 text-xs font-semibold",
                        entry.positive ? "text-accent-strong" : "text-danger",
                      )}
                    >
                      {entry.delta}
                    </span>
                  </div>
                ))}
              </div>
            </FeatureCard>
          </Reveal>

          <Reveal delayMs={90}>
            <FeatureCard
              icon={Pill}
              title="Structured Medication Catalog"
              description="Manage your pharmacy catalog with dosage forms, strengths, and barcodes."
            >
              <CatalogIllustration />
            </FeatureCard>
          </Reveal>

          <Reveal delayMs={130}>
            <FeatureCard
              icon={Bell}
              title="Reorder Watchlist"
              description="Get alerted when shelf stock reaches low levels."
            >
              <div className="flex flex-col gap-3 rounded-xl border border-line bg-ground/80 p-3 sm:p-3.5">
                {WATCHLIST_PREVIEW.map((item) => (
                  <div key={item.name} className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
                      <span className="min-w-0 truncate font-medium text-ink">{item.name}</span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="tabular text-muted">{item.count}</span>
                        <StatusPill tone={item.tone}>{item.status}</StatusPill>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
                      <div className={cn("h-full rounded-full", item.fillClass)} />
                    </div>
                  </div>
                ))}
              </div>
            </FeatureCard>
          </Reveal>

          <Reveal delayMs={170}>
            <FeatureCard
              icon={ShieldCheck}
              title="Role-based Staff Permissions"
              description="Assign roles and control access across your pharmacy team."
            >
              <TeamShieldIllustration />
            </FeatureCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
