import { BrandMark } from "@/components/ui/BrandMark";
import { cn } from "@/lib/cn";

const CURRENT_YEAR = new Date().getFullYear();

interface AppFooterProps {
  className?: string;
  maxWidthClass?: string;
}

/** Minimal footer displaying the bare Scruple Health mark and copyright notice. */
export function AppFooter({ className, maxWidthClass = "max-w-6xl" }: AppFooterProps) {
  return (
    <footer className={cn("border-t border-line bg-ground px-4 py-4 sm:px-6", className)}>
      <div
        className={cn(
          "mx-auto flex w-full flex-wrap items-center justify-between gap-2 text-xs text-muted",
          maxWidthClass,
        )}
      >
        <div className="flex items-center gap-2">
          <BrandMark variant="mark" size="sm" decorative />
          <span className="font-medium text-ink">Scruple Health</span>
        </div>
        <span>Pharmacy Operations &middot; &copy; {CURRENT_YEAR}</span>
      </div>
    </footer>
  );
}
