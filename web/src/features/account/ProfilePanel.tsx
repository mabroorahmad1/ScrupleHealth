import { ErrorState } from "@/components/ui/ErrorState";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusPill } from "@/components/ui/StatusPill";
import type { User } from "@/features/auth";
import type { Pharmacy } from "@/features/pharmacies";

export interface ProfilePanelProps {
  pharmacy: Pharmacy;
  user: User | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  canEditPharmacy: boolean;
}

function initialsOf(name: string | undefined): string {
  if (!name) return "SH";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "SH";
}

export function ProfilePanel({
  pharmacy,
  user,
  isLoading,
  isError,
  error,
  onRetry,
  canEditPharmacy,
}: ProfilePanelProps) {
  const role = pharmacy.role ?? user?.role;

  return (
    <Panel title="Profile">
      {isLoading && (
        <div className="flex flex-col gap-3 p-5">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}

      {isError && <ErrorState error={error} onRetry={onRetry} />}

      {!isLoading && !isError && (
        <div className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                aria-hidden
                className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-on-accent"
              >
                {initialsOf(user?.full_name)}
              </span>
              <div className="min-w-0">
                <p className="font-heading truncate text-lg font-semibold text-ink">
                  {user?.full_name ?? "Staff account"}
                </p>
                <p className="truncate text-sm text-muted">{user?.email}</p>
              </div>
            </div>
            {role && <StatusPill tone="neutral">{role}</StatusPill>}
          </div>

          <dl className="grid grid-cols-1 gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0">
              <dt className="text-xs text-muted">Pharmacy</dt>
              <dd className="mt-0.5 truncate font-medium text-ink">{pharmacy.name}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted">License</dt>
              <dd className="tabular mt-0.5 truncate font-medium text-ink">
                {pharmacy.license_number}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted">Country</dt>
              <dd className="mt-0.5 truncate font-medium text-ink">
                {pharmacy.country ? `${pharmacy.country} (${pharmacy.currency})` : pharmacy.currency}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted">Phone</dt>
              <dd className="tabular mt-0.5 truncate font-medium text-ink">
                {pharmacy.phone || "Not set"}
              </dd>
            </div>
            {!canEditPharmacy && (
              <div className="min-w-0 sm:col-span-2 lg:col-span-4">
                <dt className="text-xs text-muted">Address</dt>
                <dd className="mt-0.5 break-words font-medium text-ink">
                  {pharmacy.address || "Not set"}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </Panel>
  );
}
