import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getAllTasks, getProjects } from "../../firebase/firestore";
import { TASK_STATUS, TASK_STATUS_CONFIG, TASK_PRIORITY } from "../../lib/constants";
import { readSelectedProject, writeSelectedProject } from "../../lib/projectFilter";
import ProjectPicker from "../../components/projects/ProjectPicker";
import PriorityIcon from "../../components/tasks/PriorityIcon";
import {
  Clock,
  DollarSign,
  FolderKanban,
  CheckSquare,
  ListTodo,
} from "lucide-react";

const STATUS_ACCENT = {
  [TASK_STATUS.TODO]: "border-l-muted-foreground/40",
  [TASK_STATUS.IN_PROGRESS]: "border-l-blue-500",
  [TASK_STATUS.DONE]: "border-l-green-500",
};

const STATUS_BADGE = {
  [TASK_STATUS.TODO]: "bg-muted text-muted-foreground",
  [TASK_STATUS.IN_PROGRESS]: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  [TASK_STATUS.DONE]: "bg-green-500/10 text-green-600 dark:text-green-400",
};

const FILTERS = ["all", TASK_STATUS.TODO, TASK_STATUS.IN_PROGRESS, TASK_STATUS.DONE];
const FILTER_LABELS = {
  all: "All",
  [TASK_STATUS.TODO]: "To Do",
  [TASK_STATUS.IN_PROGRESS]: "In Progress",
  [TASK_STATUS.DONE]: "Done",
};

const TaskList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectMap, setProjectMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState(readSelectedProject);

  useEffect(() => {
    const load = async () => {
      try {
        const [allTasks, allProjects] = await Promise.all([
          getAllTasks(user.uid),
          getProjects(user.uid),
        ]);
        const map = {};
        allProjects.forEach((p) => { map[p.id] = p; });
        setTasks(allTasks);
        setProjects(allProjects);
        setProjectMap(map);
        // Drop a stored project filter that points at a since-deleted project
        const stored = readSelectedProject();
        if (stored !== "all" && !allProjects.some((p) => p.id === stored)) {
          setProjectFilter("all");
        }
      } catch {
        // contained
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user.uid]);

  // Persist the project choice so it carries to the Gallery page
  useEffect(() => { writeSelectedProject(projectFilter); }, [projectFilter]);

  const projectOptions = useMemo(
    () =>
      projects
        .map((p) => ({ id: p.id, title: p.title || "Untitled" }))
        .sort((a, b) => a.title.localeCompare(b.title)),
    [projects]
  );

  const inProject = projectFilter === "all"
    ? tasks
    : tasks.filter((t) => t.projectId === projectFilter);

  const filtered = filter === "all" ? inProject : inProject.filter((t) => t.status === filter);

  const counts = {
    all: inProject.length,
    [TASK_STATUS.TODO]: inProject.filter((t) => !t.status || t.status === TASK_STATUS.TODO).length,
    [TASK_STATUS.IN_PROGRESS]: inProject.filter((t) => t.status === TASK_STATUS.IN_PROGRESS).length,
    [TASK_STATUS.DONE]: inProject.filter((t) => t.status === TASK_STATUS.DONE).length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ListTodo size={20} className="text-muted-foreground" />
          <h1 className="text-xl font-bold text-foreground">Tasks</h1>
        </div>
        <ProjectPicker
          value={projectFilter}
          onChange={setProjectFilter}
          projects={projectOptions}
        />
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 border-b border-border">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-2 text-sm font-medium transition-colors relative ${
              filter === f
                ? "text-foreground after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {FILTER_LABELS[f]}
            <span className="ml-1.5 text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full">
              {counts[f]}
            </span>
          </button>
        ))}
      </div>

      {/* Task rows */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading tasks...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <CheckSquare size={36} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">
            {projectFilter === "all"
              ? "No tasks found"
              : `No ${filter === "all" ? "" : FILTER_LABELS[filter].toLowerCase() + " "}tasks in ${projectMap[projectFilter]?.title || "this project"}`}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {filtered.map((task) => {
            const status = task.status || TASK_STATUS.TODO;
            const statusCfg = TASK_STATUS_CONFIG[status];
            const proj = projectMap[task.projectId];

            const priority = task.priority || TASK_PRIORITY.MEDIUM;

            return (
              <div
                key={task.id}
                onClick={() => navigate(`/tasks/${task.id}`)}
                className={`group flex items-center gap-3 px-4 py-3 border border-border border-l-4 ${STATUS_ACCENT[status]} rounded-md bg-card hover:bg-accent/30 cursor-pointer transition-colors`}
              >
                <PriorityIcon priority={priority} showLabel />

                {/* Title + project */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${
                    status === TASK_STATUS.DONE ? "line-through text-muted-foreground" : "text-foreground"
                  }`}>
                    {task.title}
                  </p>
                  {proj && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                      <FolderKanban size={11} />
                      {proj.title}
                    </p>
                  )}
                </div>

                {/* Meta */}
                <div className="flex items-center gap-3 shrink-0">
                  {task.timeEstimate && (
                    <span className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock size={11} />
                      {task.timeEstimate}h
                    </span>
                  )}
                  <span className="hidden sm:flex items-center gap-1 text-xs font-medium text-foreground">
                    <DollarSign size={11} />
                    {(task.totalCost || 0).toFixed(2)}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_BADGE[status]}`}>
                    {statusCfg.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TaskList;
