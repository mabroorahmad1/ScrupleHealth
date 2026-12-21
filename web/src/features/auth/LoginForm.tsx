import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { logIn } from "@/features/auth/api";
import { loginSchema, type LoginValues } from "@/features/auth/auth.schema";
import { authButtonClass, authInputClass } from "@/features/auth/authStyles";
import { describeError } from "@/lib/apiClient";

interface LoginFormProps {
  onSuccess: (pharmacyId: string) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
  });

  async function submitForm(values: LoginValues) {
    setServerError(null);
    try {
      const pharmacyId = await logIn(values);
      onSuccess(pharmacyId);
    } catch (error) {
      setServerError(describeError(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(submitForm)} noValidate className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Welcome back</h1>

      {serverError && (
        <p role="alert" className="rounded-lg bg-danger-soft px-4 py-2.5 text-sm text-danger">
          {serverError}
        </p>
      )}

      <div className="flex flex-col gap-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          controlClassName={authInputClass}
          error={errors.email?.message}
          {...register("email")}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          controlClassName={authInputClass}
          error={errors.password?.message}
          {...register("password")}
        />
      </div>

      <Button type="submit" isLoading={isSubmitting} className={authButtonClass}>
        {!isSubmitting && <LogIn className="size-4" aria-hidden />}
        Log in
      </Button>
    </form>
  );
}
