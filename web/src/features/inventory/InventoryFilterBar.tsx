import { Search } from "lucide-react";
import { SelectControl } from "@/components/ui/SelectControl";
import { fieldControlClass } from "@/components/ui/TextField";
import { cn } from "@/lib/cn";

export type StockStatusFilter = "all" | "in_stock" | "low_stock" | "out_of_stock";

interface InventoryFilterBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  categories: string[];
  stockStatus: StockStatusFilter;
  onStockStatusChange: (value: StockStatusFilter) => void;
}

export function InventoryFilterBar({
  searchTerm,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categories,
  stockStatus,
  onStockStatusChange,
}: InventoryFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative min-w-0 flex-1 sm:min-w-[200px]">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <input
          type="search"
          aria-label="Search products"
          placeholder="Search name, SKU, or barcode"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(fieldControlClass, "pl-9")}
        />
      </div>
      <SelectControl
        aria-label="Filter by category"
        value={selectedCategory}
        onChange={(e) => onCategoryChange(e.target.value)}
        wrapperClassName="w-full sm:w-48"
      >
        <option value="">All categories</option>
        {categories.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </SelectControl>
      <SelectControl
        aria-label="Filter by stock status"
        value={stockStatus}
        onChange={(e) => onStockStatusChange(e.target.value as StockStatusFilter)}
        wrapperClassName="w-full sm:w-44"
      >
        <option value="all">All stock</option>
        <option value="in_stock">In stock</option>
        <option value="low_stock">Low stock</option>
        <option value="out_of_stock">Out of stock</option>
      </SelectControl>
    </div>
  );
}
