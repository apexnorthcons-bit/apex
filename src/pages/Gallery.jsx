import { useState, useEffect, useMemo, useCallback } from "react";

const PAGE_SIZE = 12;
import { useAuth } from "../context/AuthContext";
import { getProjects, getAllTasks } from "../firebase/firestore";
import { PROJECT_STATUS } from "../lib/constants";
import { readSelectedProject, writeSelectedProject } from "../lib/projectFilter";
import ProjectPicker from "../components/projects/ProjectPicker";
import { Input } from "../components/ui/input";
import { X, ChevronLeft, ChevronRight, Images, Search } from "lucide-react";

const STATUS_LABELS = {
  [PROJECT_STATUS.DRAFT]: "Draft",
  [PROJECT_STATUS.ACTIVE]: "Active",
  [PROJECT_STATUS.ON_HOLD]: "On Hold",
  [PROJECT_STATUS.COMPLETED]: "Completed",
};

function extractPhotos(projects, tasks) {
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const projectPhotos = projects.flatMap((project) =>
    (project.photos || []).map((photo) => ({
      ...photo,
      projectId: project.id,
      projectTitle: project.title || "Untitled",
      customerName: project.customerName || "",
      projectStatus: project.status,
      taskTitle: null,
    }))
  );

  const taskPhotos = tasks.flatMap((task) => {
    const project = projectMap.get(task.projectId);
    return (task.photos || []).map((photo) => ({
      ...photo,
      projectId: task.projectId,
      projectTitle: project?.title || "Untitled",
      customerName: project?.customerName || "",
      projectStatus: project?.status,
      taskTitle: task.title || "Untitled task",
    }));
  });

  return [...projectPhotos, ...taskPhotos];
}

const selectClass =
  "h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring";

const Gallery = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);

  const [search, setSearch] = useState("");
  const [filterProject, setFilterProject] = useState(readSelectedProject);
  const [filterCustomer, setFilterCustomer] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    Promise.all([getProjects(user.uid), getAllTasks(user.uid)])
      .then(([projs, tsks]) => {
        setProjects(projs);
        setTasks(tsks);
        // Drop a stored project filter that points at a since-deleted project
        const stored = readSelectedProject();
        if (stored !== "all" && !projs.some((p) => p.id === stored)) {
          setFilterProject("all");
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user.uid]);

  const allPhotos = useMemo(() => extractPhotos(projects, tasks), [projects, tasks]);

  const projectOptions = useMemo(
    () =>
      projects
        .map((p) => ({ id: p.id, title: p.title || "Untitled" }))
        .sort((a, b) => a.title.localeCompare(b.title)),
    [projects]
  );
  const customerOptions = useMemo(
    () => [...new Set(projects.map((p) => p.customerName).filter(Boolean))].sort(),
    [projects]
  );

  const filtered = useMemo(() => {
    let photos = [...allPhotos];
    const q = search.toLowerCase();
    if (q) {
      photos = photos.filter(
        (p) =>
          p.projectTitle?.toLowerCase().includes(q) ||
          p.customerName?.toLowerCase().includes(q) ||
          p.taskTitle?.toLowerCase().includes(q) ||
          p.name?.toLowerCase().includes(q)
      );
    }
    if (filterProject !== "all") photos = photos.filter((p) => p.projectId === filterProject);
    if (filterCustomer !== "all") photos = photos.filter((p) => p.customerName === filterCustomer);
    if (filterStatus !== "all") photos = photos.filter((p) => p.projectStatus === filterStatus);

    photos.sort((a, b) => {
      const da = a.uploadedAt ? new Date(a.uploadedAt) : new Date(0);
      const db = b.uploadedAt ? new Date(b.uploadedAt) : new Date(0);
      return sortOrder === "newest" ? db - da : da - db;
    });

    return photos;
  }, [allPhotos, search, filterProject, filterCustomer, filterStatus, sortOrder]);

  // Reset to first page whenever filters change
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [search, filterProject, filterCustomer, filterStatus, sortOrder]);

  // Persist the project choice so it carries to the Task list page
  useEffect(() => { writeSelectedProject(filterProject); }, [filterProject]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const hasFilters =
    search || filterProject !== "all" || filterCustomer !== "all" || filterStatus !== "all";

  const clearFilters = useCallback(() => {
    setSearch("");
    setFilterProject("all");
    setFilterCustomer("all");
    setFilterStatus("all");
  }, []);

  const handlePrev = () =>
    setLightbox((i) => (i > 0 ? i - 1 : filtered.length - 1));
  const handleNext = () =>
    setLightbox((i) => (i < filtered.length - 1 ? i + 1 : 0));

  if (loading)
    return <div className="text-muted-foreground text-sm">Loading...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Photo Gallery</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {allPhotos.length} photo{allPhotos.length !== 1 ? "s" : ""} across{" "}
          {projects.length} project{projects.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-44">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <Input
            placeholder="Search by project, customer or file…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-9"
          />
        </div>

        <ProjectPicker
          value={filterProject}
          onChange={setFilterProject}
          projects={projectOptions}
        />

        <select
          value={filterCustomer}
          onChange={(e) => setFilterCustomer(e.target.value)}
          className={selectClass}
        >
          <option value="all">All customers</option>
          {customerOptions.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className={selectClass}
        >
          <option value="all">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          className={selectClass}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="h-9 px-3 text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 rounded-md hover:bg-muted transition-colors"
          >
            <X size={13} />
            Clear
          </button>
        )}
      </div>

      {/* Result count */}
      <p className="text-xs text-muted-foreground -mt-2">
        Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} photo{filtered.length !== 1 ? "s" : ""}
        {hasFilters && allPhotos.length !== filtered.length && ` (filtered from ${allPhotos.length})`}
      </p>

      {/* Empty states */}
      {allPhotos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-28 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Images size={28} className="text-muted-foreground" />
          </div>
          <p className="font-semibold text-foreground">No photos yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Upload photos inside a project to see them here
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-sm text-muted-foreground">No photos match your filters</p>
          <button
            onClick={clearFilters}
            className="mt-2 text-sm text-primary hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Masonry grid */}
          <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-5 gap-3">
            {visible.map((photo, visIdx) => {
              const filteredIdx = filtered.indexOf(photo);
              return (
                <div
                  key={photo.path || visIdx}
                  className="relative group break-inside-avoid mb-3 rounded-xl overflow-hidden bg-muted cursor-pointer"
                  onClick={() => setLightbox(filteredIdx)}
                >
                  <img
                    src={photo.url}
                    alt={photo.name || "Photo"}
                    className="w-full h-auto block"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-3">
                    <p className="text-white text-xs font-semibold truncate leading-tight">
                      {photo.projectTitle}
                    </p>
                    {photo.taskTitle && (
                      <p className="text-white/65 text-xs truncate">Task: {photo.taskTitle}</p>
                    )}
                    {photo.customerName && (
                      <p className="text-white/65 text-xs truncate">{photo.customerName}</p>
                    )}
                    {photo.uploadedAt && (
                      <p className="text-white/45 text-xs mt-0.5">
                        {new Date(photo.uploadedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                className="px-6 py-2 rounded-md border border-input text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                Load more ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {/* Lightbox */}
      {lightbox !== null && filtered[lightbox] && (
        <div
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          {/* Top bar */}
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 py-4">
            <div>
              <p className="text-white text-sm font-medium leading-tight">
                {filtered[lightbox].projectTitle}
              </p>
              {filtered[lightbox].taskTitle && (
                <p className="text-white/50 text-xs">Task: {filtered[lightbox].taskTitle}</p>
              )}
              {filtered[lightbox].customerName && (
                <p className="text-white/50 text-xs">{filtered[lightbox].customerName}</p>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-white/40 text-sm">
                {lightbox + 1} / {filtered.length}
              </span>
              <button
                className="text-white/70 hover:text-white transition-colors"
                onClick={() => setLightbox(null)}
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Prev */}
          {filtered.length > 1 && (
            <button
              className="absolute left-4 text-white/60 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
              onClick={(e) => { e.stopPropagation(); handlePrev(); }}
            >
              <ChevronLeft size={28} />
            </button>
          )}

          {/* Image */}
          <img
            src={filtered[lightbox].url}
            alt={filtered[lightbox].name || "Photo"}
            className="max-h-[85vh] max-w-[88vw] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />

          {/* Next */}
          {filtered.length > 1 && (
            <button
              className="absolute right-4 text-white/60 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
              onClick={(e) => { e.stopPropagation(); handleNext(); }}
            >
              <ChevronRight size={28} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default Gallery;
