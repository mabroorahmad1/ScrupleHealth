import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { SplitText } from "@/components/ui/SplitText";
import { useCurrentUser } from "@/features/auth";
import {
  AddMemberDialog,
  canManageMembers,
  MembersTable,
  useActivePharmacy,
  useDeactivateMember,
  useMembers,
  type Member,
} from "@/features/pharmacies";
import { describeError } from "@/lib/apiClient";
import { notify } from "@/lib/notify";

export function StaffPage() {
  const pharmacy = useActivePharmacy();
  const userQuery = useCurrentUser();
  const [addOpen, setAddOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<Member | null>(null);
  const membersQuery = useMembers(pharmacy.id);
  const deactivateMutation = useDeactivateMember(pharmacy.id);

  const allowManage = canManageMembers(pharmacy.role);
  const members = membersQuery.data ?? [];

  async function confirmDeactivate() {
    if (!deactivateTarget) return;
    try {
      await deactivateMutation.mutateAsync(deactivateTarget.id);
      notify.success("Staff member deactivated");
      setDeactivateTarget(null);
    } catch (error) {
      notify.error(describeError(error));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SplitText
          as="h1"
          text="Staff"
          className="text-3xl font-semibold tracking-tight text-ink"
        />
        {allowManage && (
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden />
            Add member
          </Button>
        )}
      </div>

      <Panel>
        {membersQuery.isLoading && (
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}

        {membersQuery.isError && (
          <ErrorState error={membersQuery.error} onRetry={() => membersQuery.refetch()} />
        )}

        {membersQuery.data && members.length === 0 && (
          <EmptyState message="No staff members found." />
        )}

        {members.length > 0 && (
          <MembersTable
            members={members}
            canManage={allowManage}
            currentUserId={userQuery.data?.id}
            onDeactivate={(member) => setDeactivateTarget(member)}
          />
        )}
      </Panel>

      <AddMemberDialog
        pharmacyId={pharmacy.id}
        open={addOpen}
        onOpenChange={setAddOpen}
      />

      <Dialog
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null);
        }}
        title="Deactivate staff member"
        description={
          deactivateTarget
            ? `Deactivate ${deactivateTarget.full_name} (${deactivateTarget.email})? They will immediately lose access to this pharmacy.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <Button variant="secondary" onClick={() => setDeactivateTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            isLoading={deactivateMutation.isPending}
            onClick={confirmDeactivate}
          >
            Deactivate
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
