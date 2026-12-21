import * as React from "react";
import {
  CheckIcon,
  ChevronsUpDownIcon,
  Filter,
  Search,
  X,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SelectContextValue {
  value: string;
  onValueChange: (val: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled?: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  matchMode: "contains" | "startsWith";
  setMatchMode: (m: "contains" | "startsWith") => void;
  showFilterBar: boolean;
  setShowFilterBar: React.Dispatch<React.SetStateAction<boolean>>;
  labelsMap: Map<string, string>;
}

const SelectContext = React.createContext<SelectContextValue | null>(null);

function extractText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join("");
  }
  if (React.isValidElement(node)) {
    return extractText((node.props as { children?: React.ReactNode }).children);
  }
  return "";
}

function collectSelectLabels(
  children: React.ReactNode,
  map: Map<string, string>,
) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as { value?: unknown; children?: React.ReactNode };
    if (
      (child.type as any)?.displayName === "SelectItem" ||
      typeof props.value === "string"
    ) {
      if (typeof props.value === "string") {
        const label = extractText(props.children).trim();
        if (label) map.set(props.value, label);
      }
    }
    if (props.children) {
      collectSelectLabels(props.children, map);
    }
  });
}

interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  name?: string;
  required?: boolean;
  dir?: "ltr" | "rtl";
  children?: React.ReactNode;
}

function Select({
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  children,
}: SelectProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [matchMode, setMatchMode] = React.useState<"contains" | "startsWith">(
    "contains",
  );
  const [showFilterBar, setShowFilterBar] = React.useState(false);

  const value =
    controlledValue !== undefined ? controlledValue : uncontrolledValue;
  const open = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) {
        setUncontrolledOpen(next);
      }
      if (!next) setSearchQuery("");
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange],
  );

  const handleValueChange = React.useCallback(
    (nextVal: string) => {
      if (controlledValue === undefined) {
        setUncontrolledValue(nextVal);
      }
      onValueChange?.(nextVal);
      setOpen(false);
    },
    [controlledValue, onValueChange, setOpen],
  );

  const labelsMap = React.useMemo(() => {
    const map = new Map<string, string>();
    collectSelectLabels(children, map);
    return map;
  }, [children]);

  const ctxValue = React.useMemo<SelectContextValue>(
    () => ({
      value,
      onValueChange: handleValueChange,
      open,
      setOpen,
      disabled,
      searchQuery,
      setSearchQuery,
      matchMode,
      setMatchMode,
      showFilterBar,
      setShowFilterBar,
      labelsMap,
    }),
    [
      value,
      handleValueChange,
      open,
      setOpen,
      disabled,
      searchQuery,
      matchMode,
      showFilterBar,
      labelsMap,
    ],
  );

  return (
    <SelectContext.Provider value={ctxValue}>
      <Popover open={open} onOpenChange={setOpen}>
        {children}
      </Popover>
    </SelectContext.Provider>
  );
}

function SelectGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="select-group"
      className={cn("space-y-0.5", className)}
      {...props}
    />
  );
}

interface SelectValueProps extends React.ComponentProps<"span"> {
  placeholder?: string;
}

function SelectValue({
  placeholder,
  className,
  children,
  ...props
}: SelectValueProps) {
  const ctx = React.useContext(SelectContext);
  const selectedLabel = ctx?.value ? ctx.labelsMap.get(ctx.value) : undefined;
  const display = children ?? selectedLabel ?? (ctx?.value || undefined);

  return (
    <span
      data-slot="select-value"
      className={cn(
        "truncate text-left",
        !display && "text-slate-400 font-normal",
        className,
      )}
      {...props}
    >
      {display || placeholder || "Select..."}
    </span>
  );
}

const SelectTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<"button"> & { size?: "sm" | "default" }
>(({ className, size = "default", children, disabled, ...props }, ref) => {
  const ctx = React.useContext(SelectContext);
  const isDisabled = disabled || ctx?.disabled;

  return (
    <PopoverTrigger asChild>
      <button
        ref={ref}
        type="button"
        role="combobox"
        aria-expanded={ctx?.open ?? false}
        data-slot="select-trigger"
        data-size={size}
        disabled={isDisabled}
        className={cn(
          "flex w-fit items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-800 whitespace-nowrap shadow-2xs transition-all cursor-pointer outline-none",
          "hover:bg-slate-50/70 focus-visible:border-primary/50 focus-visible:ring-3 focus-visible:ring-primary/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "data-[size=default]:h-9 data-[size=sm]:h-8",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronsUpDownIcon className="size-3.5 text-slate-400 shrink-0" />
      </button>
    </PopoverTrigger>
  );
});
SelectTrigger.displayName = "SelectTrigger";

function SelectContent({
  className,
  children,
  align = "start",
  ...props
}: Omit<React.ComponentProps<typeof PopoverContent>, "align"> & {
  position?: "popper" | "item-aligned";
  align?: "start" | "center" | "end";
}) {
  const ctx = React.useContext(SelectContext);

  const matchStats = React.useMemo(() => {
    const q = (ctx?.searchQuery || "").trim().toLowerCase();
    const total = ctx?.labelsMap.size || 0;
    if (!q) return { matched: total, total };
    let matched = 0;
    for (const [val, label] of ctx?.labelsMap.entries() || []) {
      const l = label.toLowerCase();
      const v = val.toLowerCase();
      const ok =
        ctx?.matchMode === "startsWith"
          ? l.startsWith(q) || v.startsWith(q)
          : l.includes(q) || v.includes(q);
      if (ok) matched++;
    }
    return { matched, total };
  }, [ctx?.searchQuery, ctx?.matchMode, ctx?.labelsMap]);

  return (
    <PopoverContent
      data-slot="select-content"
      align={align}
      className={cn(
        "w-[var(--radix-popover-trigger-width)] min-w-[220px] p-1.5 rounded-xl border border-slate-200/80 bg-white text-slate-800 shadow-lg",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-1 mb-1.5">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <Input
            value={ctx?.searchQuery || ""}
            onChange={(e) => ctx?.setSearchQuery(e.target.value)}
            placeholder="Search..."
            className="h-8 pl-8 pr-7 text-xs rounded-lg bg-slate-50 border-slate-200/80 shadow-none"
            autoFocus
          />
          {ctx?.searchQuery && (
            <button
              type="button"
              onClick={() => ctx.setSearchQuery("")}
              className="absolute right-2 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => ctx?.setShowFilterBar((prev) => !prev)}
          title="Filter match options"
          className={cn(
            "h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
            ctx?.showFilterBar || ctx?.matchMode !== "contains"
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-slate-50 border-slate-200/80 text-slate-500 hover:text-slate-800 hover:bg-slate-100",
          )}
        >
          <Filter className="h-3.5 w-3.5" />
        </button>
      </div>

      {ctx?.showFilterBar && (
        <div className="mb-1.5 pb-1.5 border-b border-slate-100 flex items-center justify-between gap-1 text-[10px]">
          <div className="flex items-center gap-1">
            <span className="text-slate-400 font-medium">Match:</span>
            <button
              type="button"
              onClick={() => ctx.setMatchMode("contains")}
              className={cn(
                "px-1.5 py-0.5 rounded border cursor-pointer",
                ctx.matchMode === "contains"
                  ? "bg-primary/10 border-primary/30 text-primary font-semibold"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50",
              )}
            >
              Contains
            </button>
            <button
              type="button"
              onClick={() => ctx.setMatchMode("startsWith")}
              className={cn(
                "px-1.5 py-0.5 rounded border cursor-pointer",
                ctx.matchMode === "startsWith"
                  ? "bg-primary/10 border-primary/30 text-primary font-semibold"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50",
              )}
            >
              Starts with
            </button>
          </div>
          {(ctx.searchQuery || ctx.matchMode !== "contains") && (
            <button
              type="button"
              onClick={() => {
                ctx.setSearchQuery("");
                ctx.setMatchMode("contains");
              }}
              className="text-rose-600 hover:underline font-medium cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      )}

      <div className="max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
        {children}
        {matchStats.matched === 0 && (
          <div className="py-4 text-center text-xs text-slate-400">
            No matching options
          </div>
        )}
      </div>

      {(matchStats.total > 5 || ctx?.searchQuery) && (
        <div className="mt-1.5 pt-1 border-t border-slate-100 px-1 text-[10px] text-slate-400">
          Showing {matchStats.matched} of {matchStats.total}
        </div>
      )}
    </PopoverContent>
  );
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="select-label"
      className={cn(
        "px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400",
        className,
      )}
      {...props}
    />
  );
}

interface SelectItemProps extends React.ComponentProps<"button"> {
  value: string;
  disabled?: boolean;
}

function SelectItem({
  className,
  children,
  value,
  disabled = false,
  onClick,
  ...props
}: SelectItemProps) {
  const ctx = React.useContext(SelectContext);
  const labelText = React.useMemo(() => extractText(children).trim(), [children]);
  const q = (ctx?.searchQuery || "").trim().toLowerCase();

  if (q) {
    const l = labelText.toLowerCase();
    const v = value.toLowerCase();
    const matched =
      ctx?.matchMode === "startsWith"
        ? l.startsWith(q) || v.startsWith(q)
        : l.includes(q) || v.includes(q);
    if (!matched) return null;
  }

  const isSelected = ctx?.value === value;

  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      data-slot="select-item"
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e);
        if (!disabled) {
          ctx?.onValueChange(value);
        }
      }}
      className={cn(
        "relative flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer outline-none",
        isSelected
          ? "bg-primary/10 text-primary font-semibold"
          : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
      {...props}
    >
      <span className="truncate flex items-center gap-2">{children}</span>
      {isSelected && <CheckIcon className="size-3.5 text-primary shrink-0" />}
    </button>
  );
}
SelectItem.displayName = "SelectItem";

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="select-separator"
      className={cn("bg-slate-100 pointer-events-none -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton() {
  return null;
}

function SelectScrollDownButton() {
  return null;
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
