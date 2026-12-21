import { Link } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-ground p-6 text-ink">
      <div className="w-full max-w-md rounded-lg border border-line bg-surface p-6 text-center">
        <BrandMark variant="mark" size="lg" className="mx-auto mb-3" />
        <p className="tabular text-xs font-medium text-muted">404</p>
        <h1 className="mt-1 text-xl font-semibold text-ink">Page not found</h1>
        <p className="mt-2 text-sm text-muted">
          The page you requested does not exist or has moved.
        </p>
        <div className="mt-5">
          <Link
            to="/pharmacies"
            className="inline-flex h-10 items-center justify-center rounded-full bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-strong"
          >
            Go to pharmacies
          </Link>
        </div>
      </div>
    </main>
  );
}
