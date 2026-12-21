import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SelectField, type SelectOption } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { PasswordField } from "@/components/ui/PasswordField";
import { useAddMember } from "@/features/pharmacies/hooks";
import { addMemberSchema, type AddMemberValues } from "@/features/pharmacies/pharmacies.schema";
import { describeError } from "@/lib/apiClient";
import { notify } from "@/lib/notify";

const ROLE_OPTIONS: SelectOption[] = [
  { value: "Manager", label: "Manager" },
  { value: "Pharmacist", label: "Pharmacist" },
  { value: "Technician", label: "Technician" },
];

interface AddMemberDialogProps {
  pharmacyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddMemberDialog({ pharmacyId, open, onOpenChange }: AddMemberDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Register staff member"
      description="Create a staff login scoped strictly to this pharmacy."
    >
      {open && (
        <AddMemberForm
          pharmacyId={pharmacyId}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

interface AddMemberFormProps {
  pharmacyId: string;
  onClose: () => void;
}

function AddMemberForm({ pharmacyId, onClose }: AddMemberFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const mutation = useAddMember(pharmacyId);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddMemberValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "", role: "Pharmacist" },
    mode: "onBlur",
  });

  async function submitForm(values: AddMemberValues) {
    setServerError(null);
    try {
      await mutation.mutateAsync(values);
      notify.success("Staff member registered");
      onClose();
    } catch (error) {
      setServerError(describeError(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(submitForm)} noValidate className="flex flex-col gap-4">
      {serverError && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {serverError}
        </p>
      )}

      <TextField
        label="Full name"
        type="text"
        autoComplete="name"
        error={errors.fullName?.message}
        {...register("fullName")}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <PasswordField
        label="Password"
        autoComplete="new-password"
        hint="Minimum 8 characters"
        error={errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <SelectField
        label="Role"
        options={ROLE_OPTIONS}
        error={errors.role?.message}
        {...register("role")}
      />

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" isLoading={mutation.isPending}>
          Register member
        </Button>
      </div>
    </form>
  );
}
