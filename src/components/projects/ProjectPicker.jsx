import { useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, FolderKanban, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Input } from "../ui/input";
import { cn } from "@/lib/utils";

const ALL = "all";

// Searchable project filter shared by the Gallery and Task list pages.
// `projects` is [{ id, title }]; `value` is a project id or "all".
const ProjectPicker = ({ value, onChange, projects, className }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef(null);

  const options = useMemo(() => {
    const base = [{ id: ALL, title: "All projects" }, ...projects];
    const q = query.trim().toLowerCase();
    return q ? base.filter((o) => o.title.toLowerCase().includes(q)) : base;
  }, [projects, query]);

  const selected = projects.find((p) => p.id === value);
  const label = value === ALL || !selected ? "All projects" : selected.title;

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
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (options[active]) select(options[active].id);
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
            "flex h-9 min-w-48 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-foreground transition-colors hover:bg-accent/40 focus:outline-none focus:ring-2 focus:ring-ring",
            className
          )}
        >
          <FolderKanban size={14} className="shrink-0 text-muted-foreground" />
          <span className="flex-1 truncate text-left">{label}</span>
          <ChevronsUpDown size={14} className="shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-[min(20rem,calc(100vw-2rem))] p-0">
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
            placeholder="Search projects…"
            className="h-9 border-0 px-0 shadow-none focus-visible:ring-0"
          />
        </div>

        <div ref={listRef} className="max-h-64 overflow-y-auto p-1">
          {options.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              No projects match “{query}”
            </p>
          ) : (
            options.map((o, i) => (
              <button
                key={o.id}
                type="button"
                onClick={() => select(o.id)}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm",
                  i === active ? "bg-accent text-accent-foreground" : "text-foreground"
                )}
              >
                <Check
                  size={14}
                  className={cn(
                    "shrink-0",
                    o.id === value ? "opacity-100" : "opacity-0"
                  )}
                />
                <span className="truncate">{o.title}</span>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default ProjectPicker;
