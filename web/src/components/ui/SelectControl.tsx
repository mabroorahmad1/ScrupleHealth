import { ChevronDown } from "lucide-react";
import type { ReactNode, Ref, SelectHTMLAttributes } from "react";
import { fieldControlClass } from "@/components/ui/TextField";
import { cn } from "@/lib/cn";

export interface SelectControlProps extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
  ref?: Ref<HTMLSelectElement>;
  children: ReactNode;
}

export function SelectControl({
  wrapperClassName,
  className,
  children,
  ...selectProps
}: SelectControlProps) {
  return (
    <div className={cn("relative min-w-0", wrapperClassName)}>
      <select
        className={cn(
          fieldControlClass,
          "appearance-none cursor-pointer truncate pl-4 pr-10",
          className,
        )}
        {...selectProps}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}
