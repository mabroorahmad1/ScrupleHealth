import { Button } from "@/components/ui/Button";
import { StatusPill, type PillTone } from "@/components/ui/StatusPill";
import type { Member, PharmacyRole } from "@/features/pharmacies/pharmacies.schema";
import { formatDateTime } from "@/lib/format";

const ROLE_TONE: Record<PharmacyRole, PillTone> = {
  Owner: "accent",
  Manager: "accent",
  Pharmacist: "neutral",
  Technician: "neutral",
};

interface MembersTableProps {
  members: Member[];
  canManage?: boolean;
  currentUserId?: string;
  onDeactivate?: (member: Member) => void;
}

export function MembersTable({
  members,
  canManage = false,
  currentUserId,
  onDeactivate,
}: MembersTableProps) {
  const showActions = canManage && onDeactivate !== undefined;

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs font-medium text-muted">
            <th className="px-4 py-2.5 font-medium">Name</th>
            <th className="px-4 py-2.5 font-medium">Email</th>
            <th className="px-4 py-2.5 font-medium">Role</th>
            <th className="px-4 py-2.5 font-medium text-right">Joined</th>
            {showActions && <th className="px-4 py-2.5 font-medium text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {members.map((member) => {
            const canDeactivateRow =
              showActions && member.role !== "Owner" && member.user_id !== currentUserId;
            return (
              <tr key={member.id} className="h-11 transition-colors hover:bg-sunken/60">
                <td className="px-4 font-medium text-ink">{member.full_name}</td>
                <td className="px-4 text-muted">{member.email}</td>
                <td className="px-4">
                  <StatusPill tone={ROLE_TONE[member.role]}>{member.role}</StatusPill>
                </td>
                <td className="tabular px-4 text-right text-muted">
                  {formatDateTime(member.created_at)}
                </td>
                {showActions && (
                  <td className="px-4 text-right">
                    {canDeactivateRow && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeactivate(member)}
                        className="text-danger hover:bg-danger-soft"
                      >
                        Deactivate
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
