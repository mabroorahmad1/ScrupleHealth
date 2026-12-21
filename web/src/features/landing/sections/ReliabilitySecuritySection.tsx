import { Database, Layers, Lock, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import {
  RELIABILITY_PILLARS,
  type ReliabilityPillar,
} from "@/features/landing/landing.constants";

const PILLAR_ICONS: Record<ReliabilityPillar["id"], typeof Lock> = {
  isolation: Lock,
  softDelete: Database,
  atomicStock: Layers,
  security: ShieldCheck,
};

export function ReliabilitySecuritySection() {
  return (
    <section id="reliability" className="border-t border-line bg-ground py-16 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <Reveal direction="left">
            <div className="flex flex-col items-start gap-3">
              <span className="inline-flex h-7 items-center rounded-full bg-accent-soft px-3 text-xs font-medium text-accent-strong">
                Reliability &amp; privacy
              </span>
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance text-ink sm:text-4xl">
                Engineered for clinical accuracy and pharmacy privacy.
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-muted sm:text-base">
                Pharmacy stock cannot tolerate silent overwrites, mixed organization data, or
                vanished audit trails. Every inventory update runs through strict safety checks.
              </p>
            </div>
          </Reveal>

          <div className="divide-y divide-line border-y border-line">
            {RELIABILITY_PILLARS.map((pillar, index) => {
              const Icon = PILLAR_ICONS[pillar.id];
              return (
                <Reveal key={pillar.id} delayMs={index * 60}>
                  <div className="group flex items-start gap-4 py-6">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-strong transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-105">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-heading text-base font-semibold text-ink">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
