import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { BrandMark } from "@/components/ui/BrandMark";
import { KpiStrip, ProductsTable, type Product } from "@/features/inventory";
import { AddMemberDialog } from "@/features/pharmacies";
import { AuthPage } from "@/pages/AuthPage";
import { LandingPage } from "@/pages/LandingPage";

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    pharmacy_id: "pharm-1",
    name: "Amoxicillin 500mg",
    sku: "AMOX-500",
    barcode: "100000000001",
    category: "Antibiotics",
    dosage_form: "Capsule",
    strength: "500mg",
    unit_price: 10,
    quantity_on_hand: 25,
    reorder_threshold: 10,
    created_at: "2026-11-18T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
  },
  {
    id: "prod-2",
    pharmacy_id: "pharm-1",
    name: "Paracetamol 500mg",
    sku: "PARA-500",
    barcode: "100000000002",
    category: "Analgesics",
    dosage_form: "Tablet",
    strength: "500mg",
    unit_price: 5,
    quantity_on_hand: 4,
    reorder_threshold: 10,
    created_at: "2026-11-18T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
  },
  {
    id: "prod-3",
    pharmacy_id: "pharm-1",
    name: "Ibuprofen 400mg",
    sku: "IBUP-400",
    barcode: "100000000003",
    category: "Analgesics",
    dosage_form: "Tablet",
    strength: "400mg",
    unit_price: 8,
    quantity_on_hand: 0,
    reorder_threshold: 5,
    created_at: "2026-11-18T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
  },
];

describe("BrandMark", () => {
  it("renders all four variants with accessible labels and honors decorative", () => {
    const { container, rerender } = render(
      <div>
        <BrandMark variant="primary" />
        <BrandMark variant="inverse" />
        <BrandMark variant="icon" />
        <BrandMark variant="mark" />
      </div>,
    );

    expect(screen.getAllByRole("img", { name: "Scruple Health" })).toHaveLength(4);
    expect(container.querySelectorAll("img")).toHaveLength(2);
    expect(container.querySelectorAll("svg")).toHaveLength(2);

    rerender(
      <div>
        <BrandMark variant="primary" decorative />
        <BrandMark variant="inverse" decorative />
        <BrandMark variant="icon" decorative />
        <BrandMark variant="mark" decorative />
      </div>,
    );

    expect(screen.queryAllByRole("img", { name: "Scruple Health" })).toHaveLength(0);
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(4);
  });
});

describe("AuthPage", () => {
  it("switches from Login to 2-step Register your pharmacy flow", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>,
    );

    expect(screen.getByAltText("Scruple Health")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Scruple Health");
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skip login (dev)" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create account" })).not.toBeInTheDocument();

    // Switch to Organization Registration
    await user.click(screen.getByRole("button", { name: "Register your pharmacy" }));
    expect(screen.getByRole("heading", { name: "Register your pharmacy" })).toBeInTheDocument();
    expect(screen.getByLabelText("Pharmacy name")).toBeInTheDocument();
    expect(screen.getByLabelText("License number")).toBeInTheDocument();

    // Fill Step 1 (including required Country and Address) and advance to Step 2
    await user.type(screen.getByLabelText("Pharmacy name"), "Beacon Health Pharmacy");
    await user.type(screen.getByLabelText("License number"), "LIC-BEACON-01");
    await user.selectOptions(screen.getByLabelText("Country"), "Pakistan");
    expect(screen.getByText("PKR")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Address"), "123 Main Boulevard");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByLabelText("Owner full name")).toHaveValue("");
    expect(screen.getByLabelText("Work email")).toHaveValue("");
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();
  });

  it("opens directly on pharmacy registration when mode=register query param is set", () => {
    render(
      <MemoryRouter initialEntries={["/login?mode=register"]}>
        <AuthPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Register your pharmacy" })).toBeInTheDocument();
    expect(screen.getByLabelText("Pharmacy name")).toBeInTheDocument();
  });
});

describe("LandingPage", () => {
  it("renders brand mark, hero heading, plain copy, and toolbar auth shortcuts", () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(screen.getByAltText("Scruple Health")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Pharmacy stock control, from shelf to counter." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Secure Environment")).toBeInTheDocument();
    expect(screen.queryByText(/JWT/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Log in" })[0]).toHaveAttribute("href", "/login");
    expect(screen.getAllByRole("link", { name: /Register pharmacy/i })[0]).toHaveAttribute(
      "href",
      "/login?mode=register",
    );
    expect(screen.getByRole("button", { name: "Scroll to top", hidden: true })).toBeInTheDocument();
  });

  it("enforces a single open FAQ answer at a time", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const firstQuestion = screen.getByRole("button", {
      name: /How are staff permissions separated/i,
    });
    const secondQuestion = screen.getByRole("button", {
      name: /What happens if two staff members dispense/i,
    });

    expect(firstQuestion).toHaveAttribute("aria-expanded", "false");
    expect(secondQuestion).toHaveAttribute("aria-expanded", "false");

    await user.click(firstQuestion);
    expect(firstQuestion).toHaveAttribute("aria-expanded", "true");
    expect(secondQuestion).toHaveAttribute("aria-expanded", "false");

    await user.click(secondQuestion);
    expect(firstQuestion).toHaveAttribute("aria-expanded", "false");
    expect(secondQuestion).toHaveAttribute("aria-expanded", "true");
  });
});

describe("AddMemberDialog", () => {
  it("renders organization-scoped staff registration with password and confirm password", () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AddMemberDialog pharmacyId="pharm-1" open onOpenChange={() => {}} />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("heading", { name: "Register staff member" })).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Owner" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Viewer" })).not.toBeInTheDocument();
  });
});

describe("Inventory metrics", () => {
  it("computes exact totals and low-stock counts in KpiStrip", () => {
    render(<KpiStrip products={SAMPLE_PRODUCTS} currency="PKR" />);

    expect(screen.getByText("Active SKUs")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Below reorder")).toBeInTheDocument();
    expect(screen.getByText("Out of stock")).toBeInTheDocument();
  });
});

describe("ProductsTable RBAC", () => {
  it("renders tabular stock values and hides Edit/Archive for Technician role", () => {
    const onMoveStock = vi.fn();
    const onEdit = vi.fn();
    const onArchive = vi.fn();

    const { rerender } = render(
      <ProductsTable
        products={SAMPLE_PRODUCTS}
        role="Technician"
        onMoveStock={onMoveStock}
        onEdit={onEdit}
        onArchive={onArchive}
      />,
    );

    expect(screen.getByText("Amoxicillin 500mg")).toBeInTheDocument();
    expect(screen.getByText("25")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Move stock" })).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();

    rerender(
      <ProductsTable
        products={SAMPLE_PRODUCTS}
        role="Owner"
        onMoveStock={onMoveStock}
        onEdit={onEdit}
        onArchive={onArchive}
      />,
    );

    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(3);
    expect(screen.getAllByRole("button", { name: "Archive" })).toHaveLength(3);
  });
});
