import { Button } from "@/components/ui/Button";
import { describeError } from "@/lib/apiClient";

interface ErrorStateProps {
  error: unknown;
  onRetry: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 px-4 py-10 sm:items-center sm:text-center">
      <p className="text-sm text-ink">{describeError(error)}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
