import { Camera, Download, ScanBarcode, ShieldCheck, Smartphone } from "lucide-react";
import mobileAppPreview from "@/assets/showcase/mobile-app-preview.jpg";
import { Reveal } from "@/components/motion/Reveal";
import { BrandMark } from "@/components/ui/BrandMark";
import {
  MOBILE_FEATURES,
  type MobileFeatureItem,
} from "@/features/landing/landing.constants";

const ICON_MAP: Record<MobileFeatureItem["id"], typeof ScanBarcode> = {
  scanner: ScanBarcode,
  camera: Camera,
  idempotency: ShieldCheck,
  sync: Smartphone,
};

export function MobileAppSection() {
  return (
    <section id="mobile-app" className="bg-surface py-16 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-deep px-5 py-10 text-white shadow-float sm:px-10 sm:py-12 lg:px-16 lg:py-16">
          <div
            aria-hidden
            className="animate-ring-drift pointer-events-none absolute -top-24 -left-24 size-80 rounded-full border border-white/10"
          />
          <div
            aria-hidden
            className="animate-ring-drift pointer-events-none absolute -right-28 -bottom-28 size-96 rounded-full border border-white/5"
            style={{ animationDelay: "4s" }}
          />

          <div className="relative grid grid-cols-1 items-center gap-10 sm:gap-12 lg:grid-cols-[0.88fr_1.12fr]">
            <Reveal direction="left" className="relative flex justify-center">
              <div className="animate-float-gentle w-[196px] rotate-[-4deg] rounded-[34px] bg-ink p-2 shadow-float ring-1 ring-white/15 sm:w-[244px] sm:rounded-[38px]">
                <div className="relative overflow-hidden rounded-[26px] bg-deep pt-5 sm:rounded-[30px] sm:pt-6">
                  <div className="pointer-events-none absolute top-2 left-1/2 z-10 h-3.5 w-14 -translate-x-1/2 rounded-full bg-ink" />
                  <img
                    src={mobileAppPreview}
                    alt="Scruple Health Android stock and scanner screen"
                    decoding="async"
                    className="block h-auto w-full object-cover object-top"
                  />
                </div>
              </div>
            </Reveal>

            <Reveal direction="right" delayMs={80} className="flex flex-col gap-5 sm:gap-6">
              <BrandMark variant="inverse" size="sm" decorative className="self-start" />
              <div className="flex flex-col gap-3">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
                  Built for the dispensary floor.
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                  Counter staff do not need to walk back to a desktop terminal for every shelf
                  count. Scan barcodes, add missing items, and record movements directly from
                  Android.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2 sm:gap-4 sm:pt-2">
                {MOBILE_FEATURES.map((feature) => {
                  const Icon = ICON_MAP[feature.id];
                  return (
                    <div
                      key={feature.id}
                      className="rounded-lg border border-white/10 bg-white/5 p-4 transition-colors duration-150 hover:border-white/25 hover:bg-white/[0.08]"
                    >
                      <Icon className="size-4 text-accent-bright" aria-hidden />
                      <h3 className="font-heading mt-3 text-sm font-semibold text-white">
                        {feature.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                        {feature.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2">
                <a
                  href="/ScrupleHealth.apk"
                  download="ScrupleHealth.apk"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out)] hover:bg-accent-strong active:scale-[0.97] focus-visible:outline-white sm:w-auto"
                >
                  <Download className="size-4" aria-hidden />
                  <span>Download Android app</span>
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
