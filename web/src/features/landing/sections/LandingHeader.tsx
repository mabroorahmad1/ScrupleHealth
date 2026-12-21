import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { useEffect, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";
import { useIsAuthenticated } from "@/features/auth";
import { LANDING_NAV_ITEMS } from "@/features/landing/landing.constants";
import { cn } from "@/lib/cn";
import { readSessionPharmacyId } from "@/lib/session";

const PRIMARY_LINK_CLASS =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-medium whitespace-nowrap text-on-accent transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out)] hover:bg-accent-strong active:scale-[0.97]";

const SECONDARY_LINK_CLASS =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-5 text-sm font-medium whitespace-nowrap text-ink transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out)] hover:bg-sunken active:scale-[0.97]";

const SCROLL_SHADOW_THRESHOLD = 12;

export function LandingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isAuthenticated = useIsAuthenticated();
  const pharmacyId = readSessionPharmacyId();
  const workspaceHref = pharmacyId ? `/app/${pharmacyId}/overview` : "/pharmacies";

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > SCROLL_SHADOW_THRESHOLD);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function handleLogoClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-20 border-b border-line pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow] duration-200",
        scrolled
          ? "bg-surface/95 shadow-card backdrop-blur-md supports-[not(backdrop-filter:blur(1px))]:bg-surface"
          : "bg-surface/85 backdrop-blur-md supports-[not(backdrop-filter:blur(1px))]:bg-surface",
      )}
    >
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:h-20 sm:px-6 md:pr-3 md:pl-6 lg:pr-4 lg:pl-8">
        <a
          href="#top"
          onClick={handleLogoClick}
          className="inline-flex shrink-0 rounded-lg focus-visible:outline-accent"
        >
          <BrandMark variant="primary" size="lg" className="h-8 w-auto sm:h-10" />
        </a>

        <div className="hidden items-center gap-4 md:flex lg:gap-5">
          <nav aria-label="Primary" className="flex items-center gap-5 lg:gap-7">
            {LANDING_NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 text-[15px] font-medium whitespace-nowrap text-muted transition-colors duration-[var(--duration-fast)] hover:text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-accent after:transition-transform after:duration-200 hover:after:scale-x-100"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 lg:gap-3">
            {isAuthenticated ? (
              <Link to={workspaceHref} className={PRIMARY_LINK_CLASS}>
                Open workspace
              </Link>
            ) : (
              <>
                <Link to="/login" className={SECONDARY_LINK_CLASS}>
                  Log in
                </Link>
                <Link to="/login?mode=register" className={PRIMARY_LINK_CLASS}>
                  Register pharmacy
                </Link>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-sunken md:hidden"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </div>

      <DialogPrimitive.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="glass-scrim fixed inset-0 z-[var(--z-overlay)] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
          <DialogPrimitive.Content
            aria-label="Mobile navigation"
            aria-describedby=""
            className="fixed inset-y-0 right-0 z-[var(--z-modal)] flex w-[min(20rem,88vw)] flex-col justify-between overflow-y-auto overscroll-contain border-l border-line bg-surface p-6 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-float"
          >
            <DialogPrimitive.Title className="sr-only">Navigation menu</DialogPrimitive.Title>
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <BrandMark variant="primary" size="md" decorative />
                <DialogPrimitive.Close
                  aria-label="Close navigation"
                  className="grid size-10 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
                >
                  <X className="size-4" aria-hidden />
                </DialogPrimitive.Close>
              </div>

              <nav aria-label="Mobile sections" className="flex flex-col gap-1">
                {LANDING_NAV_ITEMS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-11 items-center rounded-lg px-3 text-base font-medium text-ink transition-colors hover:bg-sunken"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-line pt-5">
              {isAuthenticated ? (
                <Link
                  to={workspaceHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className={PRIMARY_LINK_CLASS}
                >
                  Open workspace
                </Link>
              ) : (
                <>
                  <Link
                    to="/login?mode=register"
                    onClick={() => setMobileMenuOpen(false)}
                    className={PRIMARY_LINK_CLASS}
                  >
                    Register pharmacy
                  </Link>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className={SECONDARY_LINK_CLASS}
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </header>
  );
}
