import * as React from "react";
import {
  ArrowUpDown,
  Check,
  ChevronsUpDown,
  Filter,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  group?: string;
  disabled?: boolean;
}

interface SearchableSelectProps {
  options: SearchableSelectOption[];
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  allowClear?: boolean;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  id?: string;
}

export function SearchableSelect({
  options,
  value = "",
  onValueChange,
  placeholder = "Select option...",
  searchPlaceholder = "Search...",
  emptyText = "No matching options",
  allowClear = false,
  disabled = false,
  className,
  triggerClassName,
  id,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeCategory, setActiveCategory] = React.useState<string>("ALL");
  const [matchMode, setMatchMode] = React.useState<"contains" | "startsWith">(
    "contains",
  );
  const [sortOrder, setSortOrder] = React.useState<"default" | "asc" | "desc">(
    "default",
  );
  const [showFilterBar, setShowFilterBar] = React.useState(false);

  const selectedOption = React.useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value],
  );

  // Extract unique categories from option.group or option.badge
  const categories = React.useMemo(() => {
    const set = new Set<string>();
    for (const opt of options) {
      const cat = opt.group || opt.badge;
      if (cat) set.add(cat);
    }
    return Array.from(set);
  }, [options]);

  const filteredOptions = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = options.filter((opt) => {
      if (activeCategory !== "ALL") {
        const cat = opt.group || opt.badge || "";
        if (cat !== activeCategory) return false;
      }
      if (!q) return true;
      const label = opt.label.toLowerCase();
      const val = opt.value.toLowerCase();
      const desc = (opt.description || "").toLowerCase();
      const badge = (opt.badge || "").toLowerCase();
      if (matchMode === "startsWith") {
        return label.startsWith(q) || val.startsWith(q);
      }
      return (
        label.includes(q) ||
        val.includes(q) ||
        desc.includes(q) ||
        badge.includes(q)
      );
    });

    if (sortOrder !== "default") {
      list = [...list].sort((a, b) =>
        sortOrder === "asc"
          ? a.label.localeCompare(b.label)
          : b.label.localeCompare(a.label),
      );
    }

    return list;
  }, [options, query, activeCategory, matchMode, sortOrder]);

  const hasActiveFilters =
    activeCategory !== "ALL" ||
    matchMode !== "contains" ||
    sortOrder !== "default";

  const handleSelect = (optValue: string) => {
    onValueChange(optValue);
    setOpen(false);
    setQuery("");
  };

  const resetFilters = () => {
    setQuery("");
    setActiveCategory("ALL");
    setMatchMode("contains");
    setSortOrder("default");
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs transition-all cursor-pointer",
            "hover:bg-slate-50/70 focus-visible:outline-none focus-visible:border-primary/50 focus-visible:ring-3 focus-visible:ring-primary/20",
            "disabled:cursor-not-allowed disabled:opacity-50",
            triggerClassName,
            className,
          )}
        >
          <span
            className={cn(
              "truncate text-left",
              !selectedOption && "text-slate-400 font-normal",
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {allowClear && value && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear selection"
                onClick={(e) => {
                  e.stopPropagation();
                  onValueChange("");
                }}
                className="rounded-md p-0.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronsUpDown className="h-3.5 w-3.5 text-slate-400" />
          </div>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[250px] p-1.5 rounded-xl border border-slate-200/80 bg-white shadow-lg"
      >
        {/* Search + Filter/Sort Controls */}
        <div className="flex items-center gap-1 mb-1.5">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 pl-8 pr-7 text-xs rounded-lg bg-slate-50 border-slate-200/80 shadow-none"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilterBar((prev) => !prev)}
            title="Filter options"
            className={cn(
              "h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
              showFilterBar || hasActiveFilters
                ? "bg-primary/10 border-primary/30 text-primary"
                : "bg-slate-50 border-slate-200/80 text-slate-500 hover:text-slate-800 hover:bg-slate-100",
            )}
          >
            <Filter className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) =>
                prev === "default" ? "asc" : prev === "asc" ? "desc" : "default",
              )
            }
            title={`Sort: ${sortOrder === "default" ? "Default" : sortOrder === "asc" ? "A → Z" : "Z → A"}`}
            className={cn(
              "h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
              sortOrder !== "default"
                ? "bg-primary/10 border-primary/30 text-primary"
                : "bg-slate-50 border-slate-200/80 text-slate-500 hover:text-slate-800 hover:bg-slate-100",
            )}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Filter Chips Bar (auto-shown when categories exist or Filter toggled) */}
        {(showFilterBar || categories.length > 1) && (
          <div className="mb-1.5 pb-1.5 border-b border-slate-100 space-y-1.5">
            {categories.length > 0 && (
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setActiveCategory("ALL")}
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer",
                    activeCategory === "ALL"
                      ? "bg-primary text-white border-primary"
                      : "bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100",
                  )}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={cn(
                      "px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer",
                      activeCategory === cat
                        ? "bg-primary text-white border-primary"
                        : "bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100",
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {showFilterBar && (
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <div className="flex items-center gap-1">
                  <span className="text-slate-400 font-medium">Match:</span>
                  <button
                    type="button"
                    onClick={() => setMatchMode("contains")}
                    className={cn(
                      "px-1.5 py-0.5 rounded border cursor-pointer",
                      matchMode === "contains"
                        ? "bg-primary/10 border-primary/30 text-primary font-semibold"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50",
                    )}
                  >
                    Contains
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatchMode("startsWith")}
                    className={cn(
                      "px-1.5 py-0.5 rounded border cursor-pointer",
                      matchMode === "startsWith"
                        ? "bg-primary/10 border-primary/30 text-primary font-semibold"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50",
                    )}
                  >
                    Starts with
                  </button>
                </div>
                {(hasActiveFilters || query) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-rose-600 hover:underline font-medium cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Options List */}
        <div className="max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
          {filteredOptions.length === 0 ? (
            <div className="py-5 text-center text-xs text-slate-400 space-y-1">
              <p>{emptyText}</p>
              {(hasActiveFilters || query) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            filteredOptions.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer",
                    isSelected
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900",
                    opt.disabled && "opacity-50 cursor-not-allowed",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate">{opt.label}</span>
                      {opt.badge && (
                        <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[10px] font-medium text-slate-600 shrink-0">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    {opt.description && (
                      <div className="text-[10px] text-slate-400 truncate">
                        {opt.description}
                      </div>
                    )}
                  </div>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer Count */}
        {(options.length > 5 || query || hasActiveFilters) && (
          <div className="mt-1.5 pt-1 border-t border-slate-100 flex items-center justify-between px-1 text-[10px] text-slate-400">
            <span>
              Showing {filteredOptions.length} of {options.length}
            </span>
            {sortOrder !== "default" && (
              <span className="font-medium text-primary">
                Sorted {sortOrder === "asc" ? "A→Z" : "Z→A"}
              </span>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
