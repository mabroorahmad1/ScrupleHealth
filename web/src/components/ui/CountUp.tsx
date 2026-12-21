import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export interface CountUpProps {
  to: number;
  from?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  formatter?: (value: number) => string;
  className?: string;
}

/**
 * React Bits CountUp:
 * Smooth numeric counter for metrics and KPI cards with cubic-bezier easing.
 */
export function CountUp({
  to,
  from = 0,
  duration = 800,
  prefix = "",
  suffix = "",
  formatter,
  className,
}: CountUpProps) {
  const [value, setValue] = useState(to);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    // If reduced motion is preferred or duration is 0, value already equals `to`
    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      duration <= 0
    ) {
      return;
    }

    const startVal = from;
    const endVal = to;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic: 1 - (1 - t)^3
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setValue(current);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        setValue(endVal);
      }
    };

    frameRef.current = requestAnimationFrame(tick);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [to, from, duration]);

  const formatted = formatter ? formatter(value) : value.toLocaleString();

  return (
    <span className={cn("tabular", className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
