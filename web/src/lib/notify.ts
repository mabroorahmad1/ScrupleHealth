import { toast } from "sonner";

export { Toaster } from "sonner";

export const notify = {
  success: (message: string) => toast.success(message),
  error: (message: string) => toast.error(message),
};
