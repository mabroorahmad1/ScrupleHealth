import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Building2 } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { SelectField, type SelectOption } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { registerPharmacy } from "@/features/auth/api";
import {
  registerPharmacySchema,
  type RegisterPharmacyValues,
} from "@/features/auth/auth.schema";
import { authButtonClass, authInputClass } from "@/features/auth/authStyles";
import { PasswordField } from "@/components/ui/PasswordField";
import { describeError } from "@/lib/apiClient";
import { COUNTRIES, currencyForCountry } from "@/lib/countries";

const COUNTRY_OPTIONS: SelectOption[] = COUNTRIES.map((country) => ({
  value: country,
  label: country,
}));

interface RegisterPharmacyFormProps {
  onSuccess: (pharmacyId: string) => void;
}

export function RegisterPharmacyForm({ onSuccess }: RegisterPharmacyFormProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    trigger,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterPharmacyValues>({
    resolver: zodResolver(registerPharmacySchema),
    defaultValues: {
      pharmacyName: "",
      licenseNumber: "",
      country: "",
      address: "",
      phone: "",
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onBlur",
  });

  const selectedCountry = useWatch({ control, name: "country" });
  const assignedCurrency = selectedCountry ? currencyForCountry(selectedCountry) : null;

  async function handleNextStep() {
    setServerError(null);
    const valid = await trigger(["pharmacyName", "licenseNumber", "country", "address", "phone"]);
    if (valid) {
      setStep(2);
    }
  }

  async function submitForm(values: RegisterPharmacyValues) {
    setServerError(null);
    try {
      const pharmacyId = await registerPharmacy(values);
      onSuccess(pharmacyId);
    } catch (error) {
      setServerError(describeError(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(submitForm)} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-4xl">
          Register your pharmacy
        </h1>
        <p className="text-xs font-medium text-muted">
          Step {step} of 2 &middot; {step === 1 ? "Pharmacy details" : "Owner account"}
        </p>
      </div>

      {serverError && (
        <p role="alert" className="rounded-lg bg-danger-soft px-4 py-2.5 text-sm text-danger">
          {serverError}
        </p>
      )}

      {step === 1 ? (
        <div key="step-1" className="flex flex-col gap-5">
          <div className="flex flex-col gap-3.5">
            <TextField
              label="Pharmacy name"
              type="text"
              autoComplete="organization"
              controlClassName={authInputClass}
              error={errors.pharmacyName?.message}
              {...register("pharmacyName")}
            />
            <TextField
              label="License number"
              type="text"
              controlClassName={authInputClass}
              error={errors.licenseNumber?.message}
              {...register("licenseNumber")}
            />
            <div className="flex flex-col gap-1">
              <SelectField
                label="Country"
                placeholder="Select country"
                options={COUNTRY_OPTIONS}
                controlClassName={authInputClass}
                error={errors.country?.message}
                {...register("country")}
              />
              {assignedCurrency && !errors.country && (
                <p className="px-1 text-xs text-muted">
                  Assigned currency: <span className="font-medium text-ink">{assignedCurrency}</span>
                </p>
              )}
            </div>
            <TextField
              label="Address"
              type="text"
              autoComplete="street-address"
              controlClassName={authInputClass}
              error={errors.address?.message}
              {...register("address")}
            />
            <TextField
              label="Phone (optional)"
              type="tel"
              autoComplete="tel"
              controlClassName={authInputClass}
              error={errors.phone?.message}
              {...register("phone")}
            />
          </div>

          <Button type="button" onClick={handleNextStep} className={authButtonClass}>
            Continue
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      ) : (
        <div key="step-2" className="flex flex-col gap-5">
          <div className="flex flex-col gap-3.5">
            <TextField
              label="Owner full name"
              type="text"
              autoComplete="name"
              controlClassName={authInputClass}
              error={errors.fullName?.message}
              {...register("fullName")}
            />
            <TextField
              label="Work email"
              type="email"
              autoComplete="email"
              controlClassName={authInputClass}
              error={errors.email?.message}
              {...register("email")}
            />
            <PasswordField
              label="Password"
              autoComplete="new-password"
              hint="Minimum 8 characters"
              controlClassName={authInputClass}
              error={errors.password?.message}
              {...register("password")}
            />
            <PasswordField
              label="Confirm password"
              autoComplete="new-password"
              controlClassName={authInputClass}
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />
          </div>

          <div className="flex w-full flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStep(1)}
              className="h-12 shrink-0 rounded-full px-4"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Back
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              className="h-12 min-w-[160px] flex-1 shrink rounded-full text-sm"
            >
              {!isSubmitting && <Building2 className="size-4 shrink-0" aria-hidden />}
              <span className="truncate">Register pharmacy</span>
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
