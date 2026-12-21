import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { TextField } from "@/components/ui/TextField";
import { useUpdateProduct } from "@/features/inventory/hooks";
import {
  updateProductSchema,
  type Product,
  type UpdateProductValues,
} from "@/features/inventory/inventory.schema";
import { describeError } from "@/lib/apiClient";
import { notify } from "@/lib/notify";

interface EditProductDialogProps {
  pharmacyId: string;
  product: Product | null;
  onOpenChange: (open: boolean) => void;
}

export function EditProductDialog({ pharmacyId, product, onOpenChange }: EditProductDialogProps) {
  return (
    <Dialog
      open={product !== null}
      onOpenChange={onOpenChange}
      title="Edit product"
      description={product ? `SKU ${product.sku} · Barcode ${product.barcode}` : undefined}
    >
      {product && (
        <EditProductForm
          key={product.id}
          pharmacyId={pharmacyId}
          product={product}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

interface EditProductFormProps {
  pharmacyId: string;
  product: Product;
  onClose: () => void;
}

function EditProductForm({ pharmacyId, product, onClose }: EditProductFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const mutation = useUpdateProduct(pharmacyId);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateProductValues>({
    resolver: zodResolver(updateProductSchema),
    defaultValues: {
      name: product.name,
      category: product.category,
      dosage_form: product.dosage_form ?? "",
      strength: product.strength ?? "",
      unit_price: product.unit_price,
      reorder_threshold: product.reorder_threshold,
    },
    mode: "onBlur",
  });

  async function submitForm(values: UpdateProductValues) {
    setServerError(null);
    try {
      await mutation.mutateAsync({ productId: product.id, values });
      notify.success("Product updated");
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
        error={errors.name?.message}
        {...register("name")}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
        <TextField
          label="Strength"
          placeholder="500mg"
          error={errors.strength?.message}
          {...register("strength")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          Save changes
        </Button>
      </div>
    </form>
  );
}
