import { Building2, LogIn } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";
import { AuthShowcase, LoginForm, RegisterPharmacyForm } from "@/features/auth";

const CURRENT_YEAR = new Date().getFullYear();

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const isRegister = searchParams.get("mode") === "register";
  const isLogin = !isRegister;
  const SwitchIcon = isLogin ? Building2 : LogIn;

  function handleSuccess(pharmacyId: string) {
    navigate(`/app/${pharmacyId}/overview`, { replace: true });
  }

  function toggleMode() {
    setSearchParams(isLogin ? { mode: "register" } : {}, { replace: true });
  }

  return (
    <div className="flex h-dvh items-center justify-center overflow-hidden bg-sunken p-3 sm:p-6 lg:p-10">
      <div className="grid h-full max-h-[760px] w-full max-w-6xl overflow-hidden rounded-xl bg-surface shadow-float lg:grid-cols-[1.05fr_1fr] lg:bg-deep">
        <AuthShowcase />

        <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-surface px-4 py-5 sm:px-10 sm:py-8 lg:px-14">
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Link to="/" className="inline-flex rounded-lg focus-visible:outline-accent">
              <BrandMark variant="primary" size="md" />
            </Link>
            <button
              type="button"
              onClick={toggleMode}
              className="inline-flex h-9 max-w-full items-center gap-2 rounded-full px-3 text-sm font-medium text-muted transition-colors duration-[var(--duration-fast)] hover:bg-sunken hover:text-ink"
            >
              <SwitchIcon className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{isLogin ? "Register your pharmacy" : "Log in"}</span>
            </button>
          </header>

          <main className="my-2 flex min-h-0 flex-1 overflow-y-auto px-1 py-4">
            <div className="m-auto w-full max-w-sm">
              {isLogin ? (
                <LoginForm onSuccess={handleSuccess} />
              ) : (
                <RegisterPharmacyForm onSuccess={handleSuccess} />
              )}
            </div>
          </main>

          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>&copy; {CURRENT_YEAR} Scruple Health</span>
            <span>Pharmacy Operations</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
