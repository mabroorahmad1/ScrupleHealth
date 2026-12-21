import { useEffect, useRef, useState } from "react";
import { WORKFLOW_STEPS } from "@/features/landing/landing.constants";
import { cn } from "@/lib/cn";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function WorkflowTimeline() {
  const listRef = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState<number>(() => (prefersReducedMotion() ? 1 : 0));

  useEffect(() => {
    const node = listRef.current;
    if (!node || typeof window === "undefined" || prefersReducedMotion()) return;

    let rafId = 0;
    let lastScrollY = window.scrollY;

    function updateProgress() {
      rafId = 0;
      const el = listRef.current;
      if (!el) return;

      const currentScrollY = window.scrollY;
      const isScrollingDown = currentScrollY >= lastScrollY;
      lastScrollY = currentScrollY;

      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;

      // Reset cleanly only if the user scrolls completely back above the section.
      if (rect.top > viewportHeight) {
        setProgress(0);
        return;
      }

      if (!isScrollingDown) return;

      const startY = viewportHeight * 0.78;
      const endY = viewportHeight * 0.24;
      const rawProgress = clamp((startY - rect.top) / Math.max(1, startY - endY), 0, 1);

      setProgress((prev) => (rawProgress > prev ? rawProgress : prev));
    }

    function scheduleUpdate() {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateProgress);
    }

    // Sync initial state on the next frame if the page loads already scrolled into the section.
    scheduleUpdate();

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const segmentCount = Math.max(1, WORKFLOW_STEPS.length - 1);
  const activeIndex =
    progress >= 0.92 ? WORKFLOW_STEPS.length - 1 : progress >= 0.48 ? 1 : 0;

  return (
    <ol ref={listRef} className="relative mt-7 space-y-3 sm:mt-10 sm:space-y-4">
      {WORKFLOW_STEPS.map((item, index) => {
        const isActive = index === activeIndex;
        const isReached =
          index === 0 || (index === 1 && progress >= 0.48) || (index === 2 && progress >= 0.92);
        const hasConnector = index < WORKFLOW_STEPS.length - 1;
        const segmentFill = clamp(progress * segmentCount - index, 0, 1);

        return (
          <li
            key={item.step}
            aria-current={isActive ? "step" : undefined}
            className={cn(
              "relative flex items-start gap-3.5 rounded-2xl px-2.5 py-4 transition-colors duration-300 ease-[var(--ease-out)] sm:gap-5 sm:px-4 sm:py-5",
              isActive ? "bg-accent-soft/45" : "bg-transparent",
            )}
          >
            {/* Exact badge-to-badge vertical connector driven strictly by scroll down */}
            {hasConnector && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[3.375rem] -bottom-[1.875rem] left-[1.75rem] w-[2px] -translate-x-1/2 overflow-hidden rounded-full bg-line sm:top-[4.125rem] sm:-bottom-[2.375rem] sm:left-[2.375rem]"
              >
                <div
                  className="h-full w-full rounded-full will-change-transform"
                  style={{
                    transform: `translate3d(0, ${(segmentFill - 1) * 100}%, 0)`,
                    background:
                      "linear-gradient(to bottom, var(--accent) 0%, var(--accent) 72%, var(--accent-bright) 100%)",
                  }}
                />
              </div>
            )}

            <span
              className={cn(
                "font-heading tabular relative z-10 mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-all duration-300 ease-[var(--ease-out)] sm:size-11 sm:text-sm",
                isActive
                  ? "scale-105 border-accent bg-accent text-on-accent ring-4 ring-accent-soft"
                  : isReached
                    ? "border-accent bg-accent text-on-accent"
                    : "border-line-strong bg-surface text-muted",
              )}
            >
              {item.step}
            </span>

            <div className="min-w-0 pt-0.5">
              <h3
                className={cn(
                  "font-heading text-base font-semibold transition-colors duration-300 sm:text-lg",
                  isActive ? "text-accent-strong" : "text-ink",
                )}
              >
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-[0.95rem]">
                {item.description}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
