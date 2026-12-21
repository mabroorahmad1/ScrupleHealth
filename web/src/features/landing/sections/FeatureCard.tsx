import type { LucideIcon } from "lucide-react";
import type { PointerEvent, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
  children: ReactNode;
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  className,
  children,
}: FeatureCardProps) {
  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  }

  return (
    <article
      onPointerMove={handlePointerMove}
      className={cn(
        "group relative grid h-full grid-cols-1 items-center gap-6 overflow-hidden rounded-2xl border border-line bg-surface p-6 shadow-card transition-[transform,border-color] duration-200 ease-[var(--ease-out)] hover:border-accent/30 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-1 sm:grid-cols-[0.84fr_1.16fr] sm:gap-7 sm:p-7",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 motion-reduce:hidden"
        style={{
          background:
            "radial-gradient(360px circle at var(--spot-x, 50%) var(--spot-y, 50%), color-mix(in oklab, var(--accent) 6%, transparent), transparent 70%)",
        }}
      />

      <div className="relative flex flex-col items-start gap-3.5">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent transition-[transform,background-color,color] duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105 [@media(hover:hover)_and_(pointer:fine)]:group-hover:bg-accent [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-on-accent">
          <Icon className="size-5" aria-hidden />
        </span>

        <h3 className="font-heading text-lg leading-snug font-semibold tracking-tight text-balance text-ink sm:text-xl">
          {title}
        </h3>

        <p className="text-sm leading-relaxed text-muted">{description}</p>
      </div>

      <div className="relative min-w-0">{children}</div>
    </article>
  );
}
