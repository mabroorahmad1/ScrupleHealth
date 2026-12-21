import { useEffect, useRef, useState, type PropsWithChildren } from "react";
import { cn } from "@/lib/cn";

export type RevealDirection = "up" | "left" | "right";

export interface RevealProps extends PropsWithChildren {
  className?: string;
  delayMs?: number;
  direction?: RevealDirection;
}

const OBSERVER_THRESHOLD = 0.12;

const HIDDEN_DIRECTION_CLASSES: Record<RevealDirection, string> = {
  up: "translate-y-5 scale-[0.98] opacity-0",
  left: "-translate-x-6 scale-[0.98] opacity-0",
  right: "translate-x-6 scale-[0.98] opacity-0",
};

function shouldShowImmediately(): boolean {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
    return true;
  }
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function Reveal({ children, className, delayMs = 0, direction = "up" }: RevealProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(shouldShowImmediately);

  useEffect(() => {
    if (visible) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: OBSERVER_THRESHOLD },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={containerRef}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(
        "transition-[opacity,transform] duration-500 ease-[var(--ease-out)] motion-reduce:transition-none",
        visible ? "translate-x-0 translate-y-0 scale-100 opacity-100" : HIDDEN_DIRECTION_CLASSES[direction],
        className,
      )}
    >
      {children}
    </div>
  );
}
