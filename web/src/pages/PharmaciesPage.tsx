import { Navigate } from "react-router-dom";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { readSessionPharmacyId } from "@/features/auth";
import { usePharmacies } from "@/features/pharmacies";

/**
 * Single-organization resolver: redirects authenticated users directly
 * into their bound pharmacy workspace (no multi-pharmacy switcher).
 */
export function PharmaciesPage() {
  const tokenPharmacyId = readSessionPharmacyId();
  const pharmaciesQuery = usePharmacies(!tokenPharmacyId);

  if (tokenPharmacyId) {
    return <Navigate to={`/app/${tokenPharmacyId}/overview`} replace />;
  }

  if (pharmaciesQuery.data && pharmaciesQuery.data.length > 0) {
    return <Navigate to={`/app/${pharmaciesQuery.data[0].id}/overview`} replace />;
  }

  if (pharmaciesQuery.isError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-sunken p-6">
        <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-float">
          <ErrorState error={pharmaciesQuery.error} onRetry={() => pharmaciesQuery.refetch()} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-sunken p-6">
      <div className="flex w-full max-w-md flex-col gap-4 rounded-xl bg-surface p-6 shadow-float">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}
