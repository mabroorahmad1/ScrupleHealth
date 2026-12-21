import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/cn";

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  /** Extra classes for the input element itself (e.g. pill shape on auth screens). */
  controlClassName?: string;
  /** Inline control rendered at the right edge of the input (e.g. password visibility toggle). */
  trailing?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

export const fieldControlClass =
  "h-10 w-full min-w-0 rounded-full border border-line-strong bg-surface px-4 text-sm text-ink placeholder:text-muted transition-colors duration-[var(--duration-fast)] hover:border-muted aria-invalid:border-danger";

export function TextField({
  label,
  error,
  hint,
  className,
  controlClassName,
  trailing,
  id,
  ...inputProps
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(fieldControlClass, trailing && "pr-12", controlClassName)}
          {...inputProps}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>
        )}
      </div>
      {message && (
        <p id={messageId} className={cn("text-xs", error ? "text-danger" : "text-muted")}>
          {message}
        </p>
      )}
    </div>
  );
}
