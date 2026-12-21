import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SelectField, type SelectOption } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { useRecordMovement } from "@/features/inventory/hooks";
import {
  createMovementSchema,
  type CreateMovementValues,
  type MovementType,
  type Product,
} from "@/features/inventory/inventory.schema";
import { canCorrectStock } from "@/lib/permissions";
import type { PharmacyRole } from "@/types/domain";
import { describeError } from "@/lib/apiClient";
import { notify } from "@/lib/notify";

interface RecordMovementDialogProps {
  pharmacyId: string;
  role: PharmacyRole | null | undefined;
  products: Product[];
  defaultProductId?: string;
  defaultType?: MovementType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DIRECTION_OPTIONS: SelectOption[] = [
  { value: "increase", label: "Increase stock" },
  { value: "decrease", label: "Decrease stock" },
];

export function RecordMovementDialog({
  pharmacyId,
  role,
  products,
  defaultProductId,
  defaultType = "receipt",
  open,
  onOpenChange,
}: RecordMovementDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Record stock movement">
      {open && (
        <RecordMovementForm
          pharmacyId={pharmacyId}
          role={role}
          products={products}
          defaultProductId={defaultProductId}
          defaultType={defaultType}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

interface RecordMovementFormProps {
  pharmacyId: string;
  role: PharmacyRole | null | undefined;
  products: Product[];
  defaultProductId?: string;
  defaultType: MovementType;
  onClose: () => void;
}

function RecordMovementForm({
  pharmacyId,
  role,
  products,
  defaultProductId,
  defaultType,
  onClose,
}: RecordMovementFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [idempotencyKey] = useState<string>(() => crypto.randomUUID());
  const mutation = useRecordMovement(pharmacyId);

  const allowAdjustment = canCorrectStock(role);
  const typeOptions: SelectOption[] = [
    { value: "receipt", label: "Receipt (stock in)" },
    { value: "issue", label: "Issue (stock out)" },
    { value: "return", label: "Return (stock in)" },
    ...(allowAdjustment ? [{ value: "adjustment", label: "Adjustment (correction)" }] : []),
  ];

  const productOptions: SelectOption[] = products.map((p) => ({
    value: p.id,
    label: `${p.name} (${p.quantity_on_hand} on hand)`,
  }));

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CreateMovementValues>({
    resolver: zodResolver(createMovementSchema),
    defaultValues: {
      product_id: defaultProductId ?? products[0]?.id ?? "",
      type: defaultType,
      quantity: 1,
      direction: "decrease",
      reason: "",
      reference_id: "",
    },
    mode: "onBlur",
  });

  const selectedType = useWatch({ control, name: "type" });

  async function submitForm(values: CreateMovementValues) {
    setServerError(null);
    try {
      await mutation.mutateAsync({ values, idempotencyKey });
      notify.success("Stock movement recorded");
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

      <SelectField
        label="Product"
        options={productOptions}
        error={errors.product_id?.message}
        {...register("product_id")}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Movement type"
          options={typeOptions}
          error={errors.type?.message}
          {...register("type")}
        />
        <TextField
          label="Quantity"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          error={errors.quantity?.message}
          {...register("quantity", { valueAsNumber: true })}
        />
      </div>

      {selectedType === "adjustment" && (
        <SelectField
          label="Adjustment direction"
          options={DIRECTION_OPTIONS}
          error={errors.direction?.message}
          {...register("direction")}
        />
      )}

      <TextField
        label="Reason"
        placeholder="Supplier delivery PO-1001"
        error={errors.reason?.message}
        {...register("reason")}
      />

      <TextField
        label="Reference ID"
        placeholder="PO-1001"
        error={errors.reference_id?.message}
        {...register("reference_id")}
      />

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" isLoading={mutation.isPending} disabled={products.length === 0}>
          Submit movement
        </Button>
      </div>
    </form>
  );
}
