import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const RING_RADIUS = 20;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const SHOW_AFTER_SCROLL_PX = 240;

function readScrollState(): { progress: number; visible: boolean } {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { progress: 0, visible: false };
  }
  const scrollY = window.scrollY;
  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
  return { progress, visible: scrollY > SHOW_AFTER_SCROLL_PX };
}

export function ScrollToTopButton() {
  const [scrollState, setScrollState] = useState(readScrollState);

  useEffect(() => {
    let rafId = 0;

    function update() {
      rafId = 0;
      setScrollState(readScrollState());
    }

    function onScroll() {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  function handleScrollToTop() {
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }

  const dashOffset = RING_CIRCUMFERENCE * (1 - scrollState.progress);

  return (
    <button
      type="button"
      onClick={handleScrollToTop}
      aria-label="Scroll to top"
      title="Back to top"
      tabIndex={scrollState.visible ? 0 : -1}
      className={cn(
        "fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-[var(--z-sticky)] grid size-12 place-items-center rounded-full bg-surface text-ink shadow-float transition-[opacity,transform,background-color] duration-200 ease-[var(--ease-out)] hover:bg-sunken active:scale-[0.95] sm:right-6 sm:bottom-6",
        scrollState.visible
          ? "translate-y-0 scale-100 opacity-100"
          : "pointer-events-none translate-y-3 scale-95 opacity-0",
      )}
    >
      <svg
        viewBox="0 0 48 48"
        className="pointer-events-none absolute inset-0 size-full -rotate-90"
        aria-hidden
      >
        <circle
          cx="24"
          cy="24"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="2.5"
          className="stroke-line-strong"
        />
        <circle
          cx="24"
          cy="24"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          className="stroke-accent transition-[stroke-dashoffset] duration-75"
        />
      </svg>
      <ArrowUp className="relative size-4" aria-hidden />
    </button>
  );
}
