import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { TextField } from "@/components/ui/TextField";
import {
  updatePharmacySchema,
  useUpdatePharmacy,
  type Pharmacy,
  type UpdatePharmacyValues,
} from "@/features/pharmacies";
import { describeError } from "@/lib/apiClient";
import { notify } from "@/lib/notify";

export interface PharmacyContactFormProps {
  pharmacy: Pharmacy;
}

export function PharmacyContactForm({ pharmacy }: PharmacyContactFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const updatePharmacyMutation = useUpdatePharmacy(pharmacy.id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdatePharmacyValues>({
    resolver: zodResolver(updatePharmacySchema),
    mode: "onBlur",
    defaultValues: {
      address: pharmacy.address ?? "",
      phone: pharmacy.phone ?? "",
    },
  });

  useEffect(() => {
    reset({
      address: pharmacy.address ?? "",
      phone: pharmacy.phone ?? "",
    });
  }, [pharmacy.address, pharmacy.phone, reset]);

  async function submitForm(values: UpdatePharmacyValues) {
    setServerError(null);
    try {
      await updatePharmacyMutation.mutateAsync(values);
      notify.success("Pharmacy details updated");
    } catch (error) {
      setServerError(describeError(error));
    }
  }

  return (
    <Panel title="Pharmacy contact">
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
        <TextField
          label="Address"
          autoComplete="street-address"
          error={errors.address?.message}
          {...register("address")}
        />
        <TextField
          label="Phone number"
          type="tel"
          autoComplete="tel"
          placeholder="Optional"
          error={errors.phone?.message}
          {...register("phone")}
        />
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="submit"
            isLoading={updatePharmacyMutation.isPending}
            className="w-full sm:w-auto"
          >
            Save details
          </Button>
        </div>
      </form>
    </Panel>
  );
}
