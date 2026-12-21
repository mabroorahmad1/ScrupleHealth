import mobileAppPreview from "@/assets/showcase/mobile-app-preview.jpg";
import webAppPreview from "@/assets/showcase/web-app-preview.png";
import { BrandMark } from "@/components/ui/BrandMark";
import { SplitText } from "@/components/ui/SplitText";

function DeviceShowcase() {
  return (
    <div className="relative flex w-full items-start justify-center pt-4">
      <div
        className="animate-showcase-enter"
        style={{ animationDelay: "120ms" }}
      >
        <div
          className="animate-float-subtle"
          style={{ animationDelay: "600ms" }}
        >
          <div className="w-[390px] translate-y-14 rotate-[2deg] rounded-xl bg-ink p-1.5 shadow-[0_28px_60px_-16px_rgb(0_0_0/0.6)] ring-1 ring-white/15 xl:w-[440px]">
            <div className="overflow-hidden rounded-lg bg-surface">
              <img
                src={webAppPreview}
                alt=""
                decoding="async"
                className="block h-auto w-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>

      <div
        className="animate-showcase-enter absolute top-2 left-1/2 z-10 -translate-x-[42%]"
        style={{ animationDelay: "240ms" }}
      >
        <div className="animate-float-gentle">
          <div className="w-[236px] rotate-[-6deg] rounded-[40px] bg-ink p-2 shadow-[0_40px_80px_-20px_rgb(0_0_0/0.72)] ring-1 ring-white/15 xl:w-[252px]">
            <div className="relative overflow-hidden rounded-[32px] bg-deep pt-7">
              <div className="pointer-events-none absolute top-2 left-1/2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-ink" />
              <img
                src={mobileAppPreview}
                alt=""
                decoding="async"
                className="block h-auto w-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthShowcase() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden flex-col items-center overflow-hidden px-10 pt-10 text-white lg:flex"
    >
      <p className="text-center text-xs text-white/60">
        Inventory, staff, and stock ledger for independent pharmacies.
      </p>

      <div className="pointer-events-none absolute top-[18%] left-1/2 size-[300px] -translate-x-1/2 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute top-[11%] left-1/2 size-[420px] -translate-x-1/2 rounded-full border border-white/5" />

      <div className="animate-showcase-enter relative mt-16 max-w-[22rem] text-center">
        <div
          className="animate-float-subtle"
          style={{ animationDelay: "300ms" }}
        >
          <SplitText
            as="p"
            text="Run your pharmacy"
            delayStep={65}
            className="font-heading justify-center text-5xl leading-[1.05] font-semibold tracking-tight text-white xl:text-6xl"
          />
        </div>
      </div>

      <div className="relative mt-10 -mb-24 flex w-full flex-1 items-start justify-center">
        <DeviceShowcase />
      </div>

      <div className="absolute bottom-8 left-10 z-20 flex items-center gap-2 text-white drop-shadow-[0_2px_8px_rgb(0_0_0/0.75)]">
        <BrandMark variant="mark" size="sm" decorative className="text-white" />
        <span className="font-heading text-sm font-bold tracking-tight">Scruple Health</span>
      </div>
    </div>
  );
}
