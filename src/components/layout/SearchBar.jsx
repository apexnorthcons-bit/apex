import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getCustomers, getProjects, getAllTasks } from "../../firebase/firestore";
import { Search, User, FolderKanban, X, ArrowLeft, ListTodo } from "lucide-react";
import { Input } from "../ui/input";
import PriorityIcon from "../tasks/PriorityIcon";
import { TASK_PRIORITY } from "../../lib/constants";

const ResultsList = ({ loading, results, onSelect }) => {
  const customers = results.filter((r) => r.type === "customer");
  const projects = results.filter((r) => r.type === "project");
  const tasks = results.filter((r) => r.type === "task");

  if (loading) {
    return (
      <div className="px-4 py-3 text-sm text-muted-foreground">Searching...</div>
    );
  }
  if (results.length === 0) {
    return (
      <div className="px-4 py-3 text-sm text-muted-foreground">No results found</div>
    );
  }

  return (
    <div>
      {customers.length > 0 && (
        <div>
          <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
            Customers
          </div>
          {customers.map((result) => (
            <button
              key={result.id}
              onClick={() => onSelect(result)}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-accent text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <User size={13} className="text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{result.name}</p>
                {result.email && (
                  <p className="text-xs text-muted-foreground truncate">{result.email}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {projects.length > 0 && (
        <div>
          <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
            Projects
          </div>
          {projects.map((result) => (
            <button
              key={result.id}
              onClick={() => onSelect(result)}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-accent text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <FolderKanban size={13} className="text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{result.title}</p>
                {result.customerName && (
                  <p className="text-xs text-muted-foreground truncate">{result.customerName}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {tasks.length > 0 && (
        <div>
          <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
            Tasks
          </div>
          {tasks.map((result) => (
            <button
              key={result.id}
              onClick={() => onSelect(result)}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-accent text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <ListTodo size={13} className="text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">{result.title}</p>
                {result.projectTitle && (
                  <p className="text-xs text-muted-foreground truncate">{result.projectTitle}</p>
                )}
              </div>
              <PriorityIcon priority={result.priority || TASK_PRIORITY.MEDIUM} size={12} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const SearchBar = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const wrapperRef = useRef(null);
  const mobileInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      setTimeout(() => mobileInputRef.current?.focus(), 50);
    }
  }, [mobileOpen]);

  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults([]);
      setDropdownOpen(false);
      return;
    }

    const search = async () => {
      setLoading(true);
      try {
        const q = query.toLowerCase();
        const [customers, projects, tasks] = await Promise.all([
          getCustomers(user.uid),
          getProjects(user.uid),
          getAllTasks(user.uid),
        ]);

        // Build a project id→title map for task subtitles
        const projectMap = {};
        projects.forEach((p) => { projectMap[p.id] = p.title; });

        const matchedCustomers = customers
          .filter(
            (c) =>
              c.name?.toLowerCase().includes(q) ||
              c.email?.toLowerCase().includes(q) ||
              c.phone?.toLowerCase().includes(q) ||
              c.address?.toLowerCase().includes(q),
          )
          .map((c) => ({ ...c, type: "customer" }));

        const matchedProjects = projects
          .filter(
            (p) =>
              p.title?.toLowerCase().includes(q) ||
              p.description?.toLowerCase().includes(q) ||
              p.customerName?.toLowerCase().includes(q),
          )
          .map((p) => ({ ...p, type: "project" }));

        const matchedTasks = tasks
          .filter(
            (t) =>
              t.title?.toLowerCase().includes(q) ||
              t.description?.toLowerCase().includes(q),
          )
          .map((t) => ({ ...t, type: "task", projectTitle: projectMap[t.projectId] || null }));

        setResults([...matchedCustomers, ...matchedProjects, ...matchedTasks]);
        setDropdownOpen(true);
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [query, user]);

  const handleSelect = (result) => {
    setQuery("");
    setResults([]);
    setDropdownOpen(false);
    setMobileOpen(false);
    if (result.type === "customer") navigate(`/customers/${result.id}`);
    else if (result.type === "project") navigate(`/projects/${result.id}`);
    else if (result.type === "task") navigate(`/tasks/${result.id}`);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setDropdownOpen(false);
  };

  const closeMobile = () => {
    setMobileOpen(false);
    handleClear();
  };

  return (
    <>
      {/* ── Mobile: icon button that opens overlay ── */}
      <button
        className="md:hidden flex items-center justify-center w-9 h-9 rounded-md text-muted-foreground hover:bg-accent transition-colors"
        onClick={() => setMobileOpen(true)}
        aria-label="Open search"
      >
        <Search size={18} />
      </button>

      {/* ── Mobile: full-screen overlay ── */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-background flex flex-col">
          <div className="flex items-center gap-2 px-3 py-3 border-b border-border">
            <button
              onClick={closeMobile}
              className="w-9 h-9 flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent transition-colors"
              aria-label="Close search"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                ref={mobileInputRef}
                placeholder="Search projects, customers, tasks..."
                className="pl-9 pr-8 h-9 bg-muted border-0"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  onClick={handleClear}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {query.length >= 2 && (
              <ResultsList loading={loading} results={results} onSelect={handleSelect} />
            )}
            {query.length === 0 && (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                Type to search projects, customers and tasks
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Desktop: inline search bar ── */}
      <div ref={wrapperRef} className="relative hidden md:block w-80">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            placeholder="Search projects, customers, tasks..."
            className="pl-9 pr-8 h-9 bg-muted border-0"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setDropdownOpen(true)}
          />
          {query && (
            <button
              onClick={handleClear}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {dropdownOpen && (
          <div className="absolute top-full mt-1 w-full bg-card border border-border rounded-md shadow-lg z-50 overflow-hidden">
            <div className="max-h-80 overflow-y-auto">
              <ResultsList loading={loading} results={results} onSelect={handleSelect} />
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default SearchBar;
