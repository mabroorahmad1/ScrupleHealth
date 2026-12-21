import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { PasswordField } from "@/components/ui/PasswordField";
import {
  changePassword,
  changePasswordSchema,
  type ChangePasswordValues,
} from "@/features/auth";
import { describeError } from "@/lib/apiClient";
import { notify } from "@/lib/notify";

export function ChangePasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onBlur",
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function submitForm(values: ChangePasswordValues) {
    setServerError(null);
    setSaving(true);
    try {
      await changePassword(values);
      reset();
      notify.success("Password updated");
    } catch (error) {
      setServerError(describeError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="Reset password">
      <form
        onSubmit={handleSubmit(submitForm)}
        noValidate
        className="flex flex-col gap-4 p-5 sm:p-6"
      >
        {serverError && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
            {serverError}
          </p>
        )}
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordField
            label="New password"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
        </div>
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="submit" variant="secondary" isLoading={saving} className="w-full sm:w-auto">
            Update password
          </Button>
        </div>
      </form>
    </Panel>
  );
}
