import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export interface SplitTextProps {
  text: string;
  className?: string;
  delayStep?: number;
  as?: "h1" | "h2" | "h3" | "span" | "p";
}

/**
 * React Bits SplitText:
 * Staggered typographic entrance revealing words smoothly without layout jump.
 */
export function SplitText({
  text,
  className,
  delayStep = 40,
  as: Component = "h1",
}: SplitTextProps) {
  const [mounted, setMounted] = useState(false);
  const words = text.split(" ");

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <Component className={cn("inline-flex flex-wrap gap-x-2 gap-y-1", className)} aria-label={text}>
      {words.map((word, wordIndex) => (
        <span
          key={`${word}-${wordIndex}`}
          aria-hidden="true"
          className="inline-block transition-[opacity,transform] duration-300 ease-[var(--ease-out)]"
          style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translate3d(0, 0, 0)" : "translate3d(0, 6px, 0)",
            transitionDelay: `${wordIndex * delayStep}ms`,
          }}
        >
          {word}
        </span>
      ))}
    </Component>
  );
}
