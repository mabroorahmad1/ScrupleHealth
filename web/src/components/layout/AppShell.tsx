import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeftRight, LayoutGrid, LogOut, Menu, Package, Users, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import { AppFooter } from "@/components/layout/AppFooter";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { clearSession } from "@/lib/session";
import { useCurrentUser } from "@/features/auth";
import { usePharmacy, type PharmacyOutletContext } from "@/features/pharmacies";
import { ApiError } from "@/lib/apiClient";
import { cn } from "@/lib/cn";

function initialsOf(name: string | undefined): string {
  if (!name) return "SH";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "SH";
}

function firstNameOf(name: string | undefined): string {
  if (!name) return "Account";
  return name.trim().split(/\s+/)[0] || "Account";
}

/**
 * Framed app shell (DESIGN.md "Frame"): sunken canvas, deep navy frame holding the sidebar,
 * and a raised light content panel with its own rounded corners.
 * Scoped strictly to the user's single Organization (Pharmacy).
 */
export function AppShell() {
  const { pharmacyId = "" } = useParams<{ pharmacyId: string }>();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userQuery = useCurrentUser();
  const pharmacyQuery = usePharmacy(pharmacyId);

  function handleLogout() {
    clearSession();
    navigate("/login", { replace: true });
  }

  const navItems = [
    { to: `/app/${pharmacyId}/overview`, label: "Overview", icon: LayoutGrid },
    { to: `/app/${pharmacyId}/inventory`, label: "Inventory", icon: Package },
    { to: `/app/${pharmacyId}/movements`, label: "Stock ledger", icon: ArrowLeftRight },
    { to: `/app/${pharmacyId}/staff`, label: "Staff", icon: Users },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-8 px-4 py-6 text-white">
      <div className="flex flex-col gap-8">
        <Link
          to={`/app/${pharmacyId}/overview`}
          aria-label="Scruple Health overview"
          className="inline-flex self-start rounded-lg px-2 focus-visible:outline-white"
        >
          <BrandMark variant="inverse" size="md" decorative />
        </Link>

        <div className="flex flex-col gap-1 rounded-lg bg-white/5 px-3.5 py-3">
          <span className="text-[11px] font-medium text-white/50">Organization</span>
          <p className="font-heading truncate text-sm font-semibold text-white">
            {pharmacyQuery.data?.name ?? "Loading pharmacy..."}
          </p>
          {pharmacyQuery.data && (
            <span className="tabular text-xs text-white/60">
              {pharmacyQuery.data.license_number}
            </span>
          )}
        </div>

        <nav aria-label="Primary" className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex h-10 items-center gap-3 rounded-full px-4 text-sm transition-colors duration-[var(--duration-fast)] focus-visible:outline-white",
                    isActive
                      ? "bg-accent font-medium text-on-accent"
                      : "text-white/70 hover:bg-white/5 hover:text-white",
                  )
                }
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-2.5">
        <NavLink
          to={`/app/${pharmacyId}/account`}
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Open account page"
          className={({ isActive }) =>
            cn(
              "flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1 text-left transition-colors duration-[var(--duration-fast)] focus-visible:outline-white",
              isActive ? "bg-white/10" : "hover:bg-white/5",
            )
          }
        >
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-on-accent"
          >
            {initialsOf(userQuery.data?.full_name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {firstNameOf(userQuery.data?.full_name)}
            </p>
            <p className="truncate text-xs text-white/60">
              {pharmacyQuery.data?.role ?? userQuery.data?.role ?? "Staff"}
            </p>
          </div>
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-danger/15 text-danger-bright transition-[transform,background-color,color] duration-[var(--duration-fast)] ease-[var(--ease-out)] hover:bg-danger hover:text-white active:scale-[0.97] focus-visible:outline-white [@media(pointer:coarse)]:size-10"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );

  let mainBody: ReactNode;
  if (pharmacyQuery.isLoading) {
    mainBody = (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  } else if (pharmacyQuery.isError) {
    const isNotFound = pharmacyQuery.error instanceof ApiError && pharmacyQuery.error.status === 404;
    mainBody = isNotFound ? (
      <div className="mx-auto max-w-md rounded-lg border border-line bg-surface p-8 text-center shadow-card">
        <h1 className="text-lg font-semibold text-ink">Pharmacy not found</h1>
        <p className="mt-2 text-sm text-muted">
          This workspace does not exist or your account belongs to a different organization.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex h-10 items-center justify-center rounded-full bg-accent px-5 text-sm font-medium text-on-accent hover:bg-accent-strong"
          >
            Go to my workspace
          </Link>
        </div>
      </div>
    ) : (
      <ErrorState error={pharmacyQuery.error} onRetry={() => pharmacyQuery.refetch()} />
    );
  } else if (pharmacyQuery.data) {
    const context: PharmacyOutletContext = { pharmacy: pharmacyQuery.data };
    mainBody = <Outlet context={context} />;
  }

  return (
    <div className="min-h-dvh bg-sunken text-ink lg:h-dvh lg:overflow-hidden lg:p-3">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[var(--z-toast)] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-on-accent"
      >
        Skip to content
      </a>

      <div className="flex min-h-dvh overflow-hidden lg:h-full lg:min-h-0 lg:rounded-xl lg:bg-deep lg:shadow-float">
        <aside className="hidden w-64 shrink-0 lg:flex lg:h-full lg:flex-col lg:overflow-hidden">
          {sidebarContent}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col bg-ground lg:h-full lg:overflow-y-auto lg:rounded-xl">
          <header className="sticky top-0 z-[var(--z-sticky)] flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="size-4" aria-hidden />
              </Button>
              <Link
                to={`/app/${pharmacyId}/overview`}
                aria-label="Scruple Health overview"
                className="inline-flex rounded-lg focus-visible:outline-accent"
              >
                <BrandMark variant="primary" size="sm" decorative />
              </Link>
            </div>
          </header>

          <main id="main-content" className="mx-auto w-full min-w-0 max-w-6xl flex-1 p-4 sm:p-6 lg:p-10">
            {mainBody}
          </main>
          <AppFooter className="bg-transparent lg:px-10" />
        </div>
      </div>

      <DialogPrimitive.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="glass-scrim fixed inset-0 z-[var(--z-overlay)] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
          <DialogPrimitive.Content
            aria-label="Navigation"
            aria-describedby=""
            className="fixed inset-y-0 left-0 z-[var(--z-modal)] w-[min(18rem,85vw)] overflow-y-auto rounded-r-xl bg-deep shadow-float"
          >
            <DialogPrimitive.Title className="sr-only">Navigation menu</DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Close navigation"
              className="absolute top-5 right-4 grid size-9 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-white"
            >
              <X className="size-4" aria-hidden />
            </DialogPrimitive.Close>
            {sidebarContent}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
