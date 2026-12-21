import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PanelProps {
  title?: string;
  action?: ReactNode;
  hover?: boolean;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, action, hover = false, className, children }: PanelProps) {
  return (
    <section
      className={cn(
        "min-w-0 overflow-hidden rounded-lg border border-line bg-surface shadow-panel",
        "transition-[transform,box-shadow,border-color] duration-200 ease-[var(--ease-out)]",
        hover && "hover:-translate-y-0.5 hover:border-line-strong hover:shadow-panel-hover motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      {title && (
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-2.5">
          <h2 className="font-heading text-sm font-semibold text-ink">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
