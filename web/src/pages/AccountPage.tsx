import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { SplitText } from "@/components/ui/SplitText";
import {
  ChangePasswordForm,
  PharmacyContactForm,
  ProfilePanel,
} from "@/features/account";
import { clearSession, useCurrentUser } from "@/features/auth";
import { canManageMembers, useActivePharmacy } from "@/features/pharmacies";
import { cn } from "@/lib/cn";

export function AccountPage() {
  const pharmacy = useActivePharmacy();
  const userQuery = useCurrentUser();
  const navigate = useNavigate();

  const canEditPharmacy = canManageMembers(pharmacy.role);

  function handleLogout() {
    clearSession();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SplitText
          as="h1"
          text="Account"
          className="text-3xl font-semibold tracking-tight text-ink"
        />
        <Button variant="destructive" onClick={handleLogout}>
          <LogOut className="size-4" aria-hidden />
          Log out
        </Button>
      </div>

      <ProfilePanel
        pharmacy={pharmacy}
        user={userQuery.data}
        isLoading={userQuery.isLoading}
        isError={userQuery.isError}
        error={userQuery.error}
        onRetry={() => userQuery.refetch()}
        canEditPharmacy={canEditPharmacy}
      />

      <div className={cn("grid grid-cols-1 gap-6", canEditPharmacy && "lg:grid-cols-2")}>
        {canEditPharmacy && <PharmacyContactForm pharmacy={pharmacy} />}
        <ChangePasswordForm />
      </div>
    </div>
  );
}
