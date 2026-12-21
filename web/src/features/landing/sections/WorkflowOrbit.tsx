import { useEffect, useRef } from "react";
import { BrandMark } from "@/components/ui/BrandMark";

interface OrbitPill {
  label: string;
  radius: number;
  angleDeg: number;
}

const ORBIT_PILLS: OrbitPill[] = [
  // Inner ring
  { label: "Barcode scan", radius: 112, angleDeg: -90 },
  { label: "Stock ledger", radius: 112, angleDeg: 30 },
  { label: "Reorder alerts", radius: 112, angleDeg: 150 },
  // Middle ring
  { label: "Staff roles", radius: 176, angleDeg: -145 },
  { label: "Strength units", radius: 176, angleDeg: -35 },
  { label: "Mobile sync", radius: 176, angleDeg: 80 },
  { label: "Audit trail", radius: 176, angleDeg: 195 },
  // Outer ring
  { label: "Receipts", radius: 238, angleDeg: -110 },
  { label: "Dispenses", radius: 238, angleDeg: 0 },
  { label: "Adjustments", radius: 238, angleDeg: 115 },
  { label: "SKU catalog", radius: 238, angleDeg: 220 },
];

const DEGREES_PER_SECOND = 5.5;

export function WorkflowOrbit() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const spinRef = useRef<HTMLDivElement | null>(null);
  const pillRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) return;

    let rafId = 0;
    let isVisible = true;
    let angle = 0;
    let lastTime = performance.now();

    function applyAngle(deg: number) {
      if (spinRef.current) {
        spinRef.current.style.transform = `rotate(${deg}deg)`;
      }
      for (const pill of pillRefs.current) {
        if (pill) {
          pill.style.transform = `translate(-50%, -50%) rotate(${-deg}deg)`;
        }
      }
    }

    function tick(now: number) {
      const dtSeconds = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      angle = (angle + dtSeconds * DEGREES_PER_SECOND) % 360;
      applyAngle(angle);
      if (isVisible) {
        rafId = requestAnimationFrame(tick);
      }
    }

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && containerRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          const nextVisible = entries.some((entry) => entry.isIntersecting);
          if (nextVisible && !isVisible) {
            isVisible = true;
            lastTime = performance.now();
            rafId = requestAnimationFrame(tick);
          } else if (!nextVisible && isVisible) {
            isVisible = false;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { threshold: 0.05 },
      );
      observer.observe(containerRef.current);
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="relative mt-6 h-[240px] w-full overflow-hidden sm:mt-8 sm:h-[360px] lg:h-[400px]"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 48% at 50% 50%, color-mix(in oklab, var(--accent) 11%, transparent) 0%, color-mix(in oklab, var(--accent) 4%, transparent) 52%, transparent 80%)",
        }}
      />

      <div
        className="relative h-full w-full overflow-hidden"
        style={{
          WebkitMaskImage:
            "radial-gradient(ellipse 68% 72% at 50% 50%, black 52%, transparent 100%)",
          maskImage:
            "radial-gradient(ellipse 68% 72% at 50% 50%, black 52%, transparent 100%)",
        }}
      >
        <div className="absolute top-1/2 left-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 scale-[0.58] min-[400px]:scale-[0.68] sm:scale-[0.92] lg:scale-100">
          <div className="absolute top-1/2 left-1/2 size-[224px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/20" />
          <div className="absolute top-1/2 left-1/2 size-[352px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/15" />
          <div className="absolute top-1/2 left-1/2 size-[476px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/10" />

          <div className="absolute top-1/2 left-1/2 z-10 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-surface shadow-float ring-1 ring-line">
            <BrandMark variant="icon" size="lg" decorative className="size-12" />
          </div>

          <div ref={spinRef} className="absolute inset-0 will-change-transform">
            {ORBIT_PILLS.map((pill, index) => {
              const rad = (pill.angleDeg * Math.PI) / 180;
              const left = 270 + Math.cos(rad) * pill.radius;
              const top = 270 + Math.sin(rad) * pill.radius;
              return (
                <span
                  key={pill.label}
                  ref={(el) => {
                    pillRefs.current[index] = el;
                  }}
                  style={{
                    left: `${left}px`,
                    top: `${top}px`,
                    transform: "translate(-50%, -50%)",
                  }}
                  className="absolute rounded-full border border-line-strong bg-surface/95 px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-ink shadow-card will-change-transform"
                >
                  {pill.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
