import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Input } from "../ui/input";
import { MATERIAL_CATEGORY_CONFIG } from "../../lib/constants";
import { cn } from "@/lib/utils";

const price = (m) => `$${Number(m.unitCost || 0).toFixed(2)}/${m.purchaseUnit || "unit"}`;

// Searchable catalog-material picker for the estimator.
// `items` is the catalog array; `value` is a material id or "".
const MaterialPicker = ({ value, onChange, items, className }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...items].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    if (!q) return sorted;
    return sorted.filter((m) => {
      const cat = MATERIAL_CATEGORY_CONFIG[m.category]?.label || "";
      return `${m.name} ${cat}`.toLowerCase().includes(q);
    });
  }, [items, query]);

  const selected = items.find((m) => m.id === value);

  const select = (id) => {
    onChange(id);
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && options[active]) {
      e.preventDefault();
      select(options[active].id);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setQuery("");
          setActive(0);
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-md border border-input bg-background px-2.5 text-sm transition-colors hover:bg-accent/40 focus:outline-none focus:ring-2 focus:ring-ring",
            className
          )}
        >
          <span className={cn("flex-1 truncate text-left", !selected && "text-muted-foreground")}>
            {selected ? selected.name : "Select material…"}
          </span>
          {selected && (
            <span className="shrink-0 text-xs text-muted-foreground">{price(selected)}</span>
          )}
          <ChevronsUpDown size={13} className="shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-[min(28rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search size={14} className="shrink-0 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search materials…"
            className="h-9 border-0 px-0 shadow-none focus-visible:ring-0"
          />
        </div>

        <div className="max-h-72 overflow-y-auto p-1">
          {options.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              No materials match “{query}”
            </p>
          ) : (
            options.map((m, i) => {
              const cat = MATERIAL_CATEGORY_CONFIG[m.category]?.label;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => select(m.id)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left",
                    i === active ? "bg-accent text-accent-foreground" : "text-foreground"
                  )}
                >
                  <Check
                    size={14}
                    className={cn("shrink-0", m.id === value ? "opacity-100" : "opacity-0")}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{m.name}</span>
                    {cat && (
                      <span className="block text-xs text-muted-foreground">{cat}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {price(m)}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default MaterialPicker;
