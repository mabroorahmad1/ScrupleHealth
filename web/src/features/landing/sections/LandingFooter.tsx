import { Link } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";

const CURRENT_YEAR = new Date().getFullYear();

const PLATFORM_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Mobile app", href: "#mobile-app" },
  { label: "How it works", href: "#how-it-works" },
];

const TRUST_LINKS = [
  { label: "Reliability & privacy", href: "#reliability" },
  { label: "FAQ", href: "#faq" },
  { label: "Back to top", href: "#top" },
];

const FOOTER_LINK_CLASS =
  "inline-flex py-1 text-sm text-white/70 transition-colors duration-[var(--duration-fast)] hover:text-white active:text-white focus-visible:outline-white";

export function LandingFooter() {
  return (
    <footer className="border-t border-white/10 bg-deep pb-[env(safe-area-inset-bottom,0px)] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:py-14 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-10">
          <div className="col-span-2 flex flex-col items-start gap-4 lg:col-span-1">
            <BrandMark
              variant="inverse"
              size="lg"
              decorative
              className="h-10 w-auto sm:h-11"
            />
            <p className="max-w-xs text-sm leading-relaxed text-white/70">
              Inventory, stock ledger, and mobile barcode scanning for independent pharmacies.
            </p>
          </div>

          <div>
            <h2 className="font-heading text-xs font-semibold tracking-wider text-white uppercase">
              Platform
            </h2>
            <ul className="mt-3.5 flex flex-col gap-1.5 sm:mt-4">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={FOOTER_LINK_CLASS}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-heading text-xs font-semibold tracking-wider text-white uppercase">
              Trust
            </h2>
            <ul className="mt-3.5 flex flex-col gap-1.5 sm:mt-4">
              {TRUST_LINKS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={FOOTER_LINK_CLASS}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <h2 className="font-heading text-xs font-semibold tracking-wider text-white uppercase">
              Workspace
            </h2>
            <ul className="mt-3.5 flex flex-col gap-1.5 sm:mt-4">
              <li>
                <Link
                  to="/login?mode=register"
                  className="inline-flex py-1 text-sm font-medium text-accent-bright transition-colors duration-[var(--duration-fast)] hover:text-white hover:underline focus-visible:outline-white"
                >
                  Register pharmacy
                </Link>
              </li>
              <li>
                <Link to="/login" className={FOOTER_LINK_CLASS}>
                  Log in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {CURRENT_YEAR} Scruple Health. All rights reserved.</p>
          <p>Web Portal &middot; Mobile App</p>
        </div>
      </div>
    </footer>
  );
}
