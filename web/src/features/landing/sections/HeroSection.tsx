import { ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import webAppPreview from "@/assets/showcase/web-app-preview.png";
import { SplitText } from "@/components/ui/SplitText";
import { HERO_HIGHLIGHTS } from "@/features/landing/landing.constants";

const MAX_DASHBOARD_PAN_PX = 190;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function HeroSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let rafId = 0;

    function updateProgress() {
      rafId = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, rect.height * 0.85);
      const raw = -rect.top / travel;
      setScrollProgress(Math.min(1, Math.max(0, raw)));
    }

    function onScroll() {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(updateProgress);
    }

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const panY = Math.round(scrollProgress * MAX_DASHBOARD_PAN_PX);

  return (
    <section
      ref={sectionRef}
      id="top"
      className="relative overflow-hidden border-b border-line bg-surface lg:min-h-[720px]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(110% 80% at 86% -12%, color-mix(in oklab, var(--accent) 16%, transparent) 0%, color-mix(in oklab, var(--accent) 5%, transparent) 44%, transparent 74%), radial-gradient(90% 80% at 4% 106%, color-mix(in oklab, var(--deep) 10%, transparent) 0%, color-mix(in oklab, var(--deep) 4%, transparent) 44%, transparent 76%)",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-10 pb-14 sm:px-6 sm:pt-20 sm:pb-24 lg:px-8 lg:pt-24 lg:pb-28">
        <div className="flex max-w-xl flex-col items-start gap-5 sm:gap-6 lg:w-[44%]">
          <span className="animate-showcase-enter inline-flex h-7 items-center rounded-full bg-accent-soft px-3.5 text-xs font-medium text-accent-strong">
            Pharmacy Operations Platform
          </span>

          <SplitText
            as="h1"
            text="Pharmacy stock control, from shelf to counter."
            delayStep={45}
            className="font-heading text-[2.125rem] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-5xl xl:text-[3.5rem]"
          />

          <p
            className="animate-showcase-enter max-w-lg text-[0.95rem] leading-relaxed text-muted sm:text-lg"
            style={{ animationDelay: "140ms" }}
          >
            Manage medication catalogs, reorder thresholds, role-scoped staff, and complete
            stock movement history across your web portal and mobile app.
          </p>

          <div
            className="animate-showcase-enter flex w-full flex-col items-stretch gap-3 pt-1 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center"
            style={{ animationDelay: "220ms" }}
          >
            <Link
              to="/login?mode=register"
              className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out)] hover:bg-accent-strong active:scale-[0.97] sm:w-auto"
            >
              <span>Register pharmacy</span>
              <ArrowRight
                className="size-4 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
            <Link
              to="/login"
              className="inline-flex h-11 w-full items-center justify-center rounded-full border border-line-strong bg-surface px-6 text-sm font-medium text-ink transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out)] hover:bg-sunken active:scale-[0.97] sm:w-auto"
            >
              Log in
            </Link>
          </div>

          <ul
            className="animate-showcase-enter flex w-full flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-line pt-5 text-xs font-medium text-muted sm:gap-x-6"
            style={{ animationDelay: "300ms" }}
          >
            {HERO_HIGHLIGHTS.map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 shrink-0 text-accent" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="animate-showcase-enter mt-10 sm:mt-12 lg:hidden" style={{ animationDelay: "180ms" }}>
          <div className="overflow-hidden rounded-2xl border border-line-strong bg-surface/80 p-2 shadow-float backdrop-blur-md supports-[not(backdrop-filter:blur(1px))]:bg-surface">
            <div className="mb-2 flex items-center gap-1.5 px-2 pt-1">
              <span className="size-2.5 rounded-full bg-ink/15" aria-hidden />
              <span className="size-2.5 rounded-full bg-ink/15" aria-hidden />
              <span className="size-2.5 rounded-full bg-ink/15" aria-hidden />
            </div>
            <div className="max-h-[300px] overflow-hidden rounded-xl border border-line bg-ground sm:max-h-[420px]">
              <img
                src={webAppPreview}
                alt="Scruple Health web overview dashboard"
                decoding="async"
                className="block h-auto w-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>

      <div
        className="animate-showcase-enter pointer-events-none absolute top-10 right-0 bottom-0 left-[48%] hidden lg:flex lg:flex-col"
        style={{ animationDelay: "140ms" }}
      >
        <div className="flex h-full w-full flex-col rounded-tl-[22px] border border-r-0 border-b-0 border-white/85 bg-surface/65 p-3 pr-0 pb-0 shadow-float backdrop-blur-xl supports-[not(backdrop-filter:blur(1px))]:bg-surface [mask-image:linear-gradient(180deg,black_0%,black_78%,transparent_100%)]">
          <div className="mb-2.5 flex shrink-0 items-center gap-2 px-3 pt-1">
            <span className="size-2.5 rounded-full bg-ink/15" aria-hidden />
            <span className="size-2.5 rounded-full bg-ink/15" aria-hidden />
            <span className="size-2.5 rounded-full bg-ink/15" aria-hidden />
          </div>

          <div className="min-h-0 flex-1 overflow-hidden rounded-tl-xl border border-r-0 border-b-0 border-line bg-ground">
            <img
              src={webAppPreview}
              alt="Scruple Health web overview dashboard"
              decoding="async"
              style={{ transform: `translate3d(0, -${panY}px, 0)` }}
              className="block h-auto w-full min-w-[820px] object-cover object-left-top will-change-transform motion-reduce:transform-none xl:min-w-[960px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
