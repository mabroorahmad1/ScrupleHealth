import scrupleLogoInverse from "@/assets/logos/scruple-logo-inverse.png";
import scrupleLogoPrimary from "@/assets/logos/scruple-logo-primary.png";
import { cn } from "@/lib/cn";

export type BrandVariant = "primary" | "inverse" | "icon" | "mark";
export type BrandSize = "sm" | "md" | "lg";

interface BrandMarkProps {
  variant?: BrandVariant;
  size?: BrandSize;
  decorative?: boolean;
  className?: string;
}

const LOCKUP_SIZE_CLASSES: Record<BrandSize, string> = {
  sm: "h-6 w-auto",
  md: "h-8 w-auto",
  lg: "h-10 w-auto",
};

const ICON_SIZE_CLASSES: Record<BrandSize, string> = {
  sm: "size-7",
  md: "size-8",
  lg: "size-10",
};

const MARK_SIZE_CLASSES: Record<BrandSize, string> = {
  sm: "size-4",
  md: "size-5",
  lg: "size-7",
};

/** Renders one of the four separated Scruple Health brand logo variants. */
export function BrandMark({
  variant = "primary",
  size = "md",
  decorative = false,
  className,
}: BrandMarkProps) {
  if (variant === "primary" || variant === "inverse") {
    const isInverse = variant === "inverse";
    return (
      <img
        src={isInverse ? scrupleLogoInverse : scrupleLogoPrimary}
        alt={decorative ? "" : "Scruple Health"}
        aria-hidden={decorative || undefined}
        width={isInverse ? 220 : 468}
        height={isInverse ? 60 : 125}
        draggable={false}
        className={cn(
          "shrink-0 select-none object-contain",
          LOCKUP_SIZE_CLASSES[size],
          className,
        )}
      />
    );
  }

  const a11yProps = decorative
    ? ({ "aria-hidden": true } as const)
    : ({ role: "img", "aria-label": "Scruple Health" } as const);

  if (variant === "icon") {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        className={cn("shrink-0", ICON_SIZE_CLASSES[size], className)}
        {...a11yProps}
      >
        <rect width="120" height="120" rx="24" fill="var(--accent)" />
        <rect x="50.5" y="26.5" width="19" height="67" rx="9.5" fill="var(--on-accent)" />
        <rect x="26.5" y="50.5" width="67" height="19" rx="9.5" fill="var(--on-accent)" />
        <circle cx="86.5" cy="33.5" r="10" fill="var(--on-accent)" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 72 72"
      fill="none"
      className={cn("shrink-0 text-accent", MARK_SIZE_CLASSES[size], className)}
      {...a11yProps}
    >
      <rect x="25" y="4" width="19" height="67" rx="9.5" fill="currentColor" />
      <rect x="1" y="28" width="67" height="19" rx="9.5" fill="currentColor" />
      <circle cx="61" cy="11" r="10" fill="currentColor" />
    </svg>
  );
}
