import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SelectControl } from "@/components/ui/SelectControl";
import { fieldControlClass, TextField } from "@/components/ui/TextField";
import { useCreateProduct } from "@/features/inventory/hooks";
import {
  createProductSchema,
  STRENGTH_UNITS,
  type CreateProductValues,
  type StrengthUnit,
} from "@/features/inventory/inventory.schema";
import { cn } from "@/lib/cn";
import { describeError } from "@/lib/apiClient";
import { notify } from "@/lib/notify";

interface CreateProductDialogProps {
  pharmacyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DEFAULT_VALUES: CreateProductValues = {
  name: "",
  sku: "",
  barcode: "",
  category: "General",
  dosage_form: "",
  strength: "",
  unit_price: 0,
  initial_quantity: 0,
  reorder_threshold: 10,
};

export function CreateProductDialog({ pharmacyId, open, onOpenChange }: CreateProductDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Add product">
      {open && (
        <CreateProductForm
          pharmacyId={pharmacyId}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

interface CreateProductFormProps {
  pharmacyId: string;
  onClose: () => void;
}

function CreateProductForm({ pharmacyId, onClose }: CreateProductFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [strengthAmount, setStrengthAmount] = useState("");
  const [strengthUnit, setStrengthUnit] = useState<StrengthUnit>("mg");
  const [strengthError, setStrengthError] = useState<string | null>(null);
  const strengthInputId = useId();
  const mutation = useCreateProduct(pharmacyId);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateProductValues>({
    resolver: zodResolver(createProductSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onBlur",
  });

  async function submitForm(values: CreateProductValues) {
    setServerError(null);
    const trimmedAmount = strengthAmount.trim();
    if (trimmedAmount) {
      const numericAmount = Number(trimmedAmount);
      if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        setStrengthError("Enter a positive strength amount");
        return;
      }
    }
    setStrengthError(null);

    try {
      await mutation.mutateAsync({
        ...values,
        strength: trimmedAmount ? `${trimmedAmount}${strengthUnit}` : "",
      });
      notify.success("Product added");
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
        label="Product name"
        placeholder="Amoxicillin 500mg"
        error={errors.name?.message}
        {...register("name")}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="SKU"
          placeholder="AMOX-500-CAP"
          error={errors.sku?.message}
          {...register("sku")}
        />
        <TextField
          label="Barcode"
          placeholder="012345678901"
          error={errors.barcode?.message}
          {...register("barcode")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Category"
          error={errors.category?.message}
          {...register("category")}
        />
        <TextField
          label="Dosage form"
          placeholder="Capsule"
          error={errors.dosage_form?.message}
          {...register("dosage_form")}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <label htmlFor={strengthInputId} className="text-sm font-medium text-ink">
          Strength
        </label>
        <div className="grid grid-cols-[1fr_7.5rem] gap-2">
          <input
            id={strengthInputId}
            type="number"
            step="any"
            min="0"
            inputMode="decimal"
            placeholder="e.g. 50"
            value={strengthAmount}
            aria-invalid={strengthError ? true : undefined}
            onChange={(event) => {
              setStrengthAmount(event.target.value);
              if (strengthError) setStrengthError(null);
            }}
            className={cn(fieldControlClass, "tabular-nums")}
          />
          <SelectControl
            aria-label="Strength unit"
            value={strengthUnit}
            onChange={(event) => setStrengthUnit(event.target.value as StrengthUnit)}
          >
            {STRENGTH_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </SelectControl>
        </div>
        {strengthError && <p className="text-xs text-danger">{strengthError}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TextField
          label="Unit price"
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          error={errors.unit_price?.message}
          {...register("unit_price", { valueAsNumber: true })}
        />
        <TextField
          label="Initial stock"
          type="number"
          step="1"
          min="0"
          inputMode="numeric"
          error={errors.initial_quantity?.message}
          {...register("initial_quantity", { valueAsNumber: true })}
        />
        <TextField
          label="Reorder threshold"
          type="number"
          step="1"
          min="0"
          inputMode="numeric"
          error={errors.reorder_threshold?.message}
          {...register("reorder_threshold", { valueAsNumber: true })}
        />
      </div>

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" isLoading={mutation.isPending}>
          Save product
        </Button>
      </div>
    </form>
  );
}
