import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { FAQ_ITEMS } from "@/features/landing/landing.constants";
import { cn } from "@/lib/cn";

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const idPrefix = useId();

  function toggleItem(index: number) {
    setOpenIndex((prev) => (prev === index ? null : index));
  }

  return (
    <section id="faq" className="bg-surface py-16 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex h-7 items-center rounded-full bg-accent-soft px-3 text-xs font-medium text-accent-strong">
              FAQ
            </span>
            <h2 className="font-heading mt-3 text-2xl font-semibold tracking-tight text-balance text-ink sm:text-4xl">
              Common questions from pharmacy teams.
            </h2>
          </div>
        </Reveal>

        <Reveal delayMs={60}>
          <div className="mx-auto mt-8 max-w-3xl divide-y divide-line rounded-xl border border-line bg-ground px-4 shadow-card sm:mt-12 sm:px-6">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openIndex === index;
              const triggerId = `${idPrefix}-trigger-${index}`;
              const panelId = `${idPrefix}-panel-${index}`;

              return (
                <div key={item.question} className="py-1">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(index)}
                    className="flex min-h-12 w-full items-center justify-between gap-4 py-3.5 text-left text-sm font-semibold text-ink transition-colors duration-[var(--duration-fast)] hover:text-accent-strong active:text-accent-strong sm:py-4 sm:text-base"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-muted transition-transform duration-200 ease-[var(--ease-out)]",
                        isOpen && "rotate-180 text-accent-strong",
                      )}
                      aria-hidden
                    />
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-200 ease-[var(--ease-out)]",
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="pr-4 pb-4 text-sm leading-relaxed text-muted sm:pr-8">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
