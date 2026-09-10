import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TASK_STATUS, TASK_STATUS_CONFIG, TASK_PRIORITY } from "../../lib/constants";
import PriorityIcon from "./PriorityIcon";
import { GripVertical, ChevronUp, ChevronDown } from "lucide-react";

const STATUS_BADGE = {
  [TASK_STATUS.TODO]: "bg-muted text-muted-foreground",
  [TASK_STATUS.IN_PROGRESS]: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  [TASK_STATUS.DONE]: "bg-green-500/10 text-green-600 dark:text-green-400",
};
const STATUS_BAR = {
  [TASK_STATUS.TODO]: "bg-muted-foreground/30",
  [TASK_STATUS.IN_PROGRESS]: "bg-blue-500",
  [TASK_STATUS.DONE]: "bg-green-500",
};

const GRID = "grid-cols-[24px_4px_96px_1fr_1.6fr_92px]";
const GRID_STATIC = "grid-cols-[4px_96px_1fr_1.6fr_92px]";

const TaskReorderList = ({ tasks, canReorder = false, onReorder }) => {
  const navigate = useNavigate();
  const [items, setItems] = useState(tasks);
  const [syncedFrom, setSyncedFrom] = useState(tasks);
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);

  // Re-sync when the parent hands us a new task array (React's render-phase pattern)
  if (tasks !== syncedFrom) {
    setSyncedFrom(tasks);
    setItems(tasks);
  }

  const commit = (arr) => {
    setItems(arr);
    onReorder?.(arr.map((t) => t.id));
  };

  const drop = (targetId) => {
    if (!dragId || dragId === targetId) return;
    const arr = [...items];
    const from = arr.findIndex((t) => t.id === dragId);
    const to = arr.findIndex((t) => t.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = arr.splice(from, 1);
    arr.splice(to, 0, moved);
    commit(arr);
  };

  const nudge = (id, dir) => {
    const arr = [...items];
    const i = arr.findIndex((t) => t.id === id);
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    commit(arr);
  };

  const clearDrag = () => {
    setDragId(null);
    setOverId(null);
  };

  return (
    <div>
      {/* Column headers */}
      <div
        className={`grid ${canReorder ? GRID : GRID_STATIC} gap-3 px-4 py-2 border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground`}
      >
        {canReorder && <span />}
        <span />
        <span>Priority</span>
        <span>Title</span>
        <span>Description</span>
        <span>Status</span>
      </div>

      {items.map((task, idx) => {
        const status = task.status || TASK_STATUS.TODO;
        const priority = task.priority || TASK_PRIORITY.MEDIUM;
        const statusCfg = TASK_STATUS_CONFIG[status];

        return (
          <div
            key={task.id}
            draggable={canReorder}
            onDragStart={(e) => {
              setDragId(task.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              if (!canReorder || !dragId) return;
              e.preventDefault();
              if (overId !== task.id) setOverId(task.id);
            }}
            onDrop={(e) => {
              e.preventDefault();
              drop(task.id);
              clearDrag();
            }}
            onDragEnd={clearDrag}
            onClick={() => navigate(`/tasks/${task.id}`)}
            className={`group grid ${canReorder ? GRID : GRID_STATIC} gap-3 items-center px-4 py-2.5 border-b border-border last:border-0 cursor-pointer transition-colors ${
              dragId === task.id ? "opacity-40" : "hover:bg-accent/40"
            } ${overId === task.id && dragId !== task.id ? "border-t-2 border-t-primary" : ""}`}
          >
            {canReorder && (
              <div
                className="flex flex-col items-center -my-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => nudge(task.id, -1)}
                  disabled={idx === 0}
                  className="text-muted-foreground/50 hover:text-foreground disabled:opacity-20 md:hidden"
                  aria-label="Move up"
                >
                  <ChevronUp size={13} />
                </button>
                <GripVertical
                  size={14}
                  className="hidden cursor-grab text-muted-foreground/40 group-hover:text-muted-foreground active:cursor-grabbing md:block"
                />
                <button
                  type="button"
                  onClick={() => nudge(task.id, 1)}
                  disabled={idx === items.length - 1}
                  className="text-muted-foreground/50 hover:text-foreground disabled:opacity-20 md:hidden"
                  aria-label="Move down"
                >
                  <ChevronDown size={13} />
                </button>
              </div>
            )}

            {/* Status bar */}
            <span className={`w-0.5 h-4 rounded-full justify-self-center ${STATUS_BAR[status]}`} />

            {/* Priority */}
            <PriorityIcon priority={priority} showLabel />

            {/* Title */}
            <span
              className={`text-sm font-medium truncate ${
                status === TASK_STATUS.DONE ? "line-through text-muted-foreground" : "text-foreground"
              }`}
            >
              {task.title}
            </span>

            {/* Description */}
            <span className="text-xs text-muted-foreground truncate">
              {task.description || "—"}
            </span>

            {/* Status */}
            <span className={`text-xs px-2 py-0.5 rounded font-medium w-fit ${STATUS_BADGE[status]}`}>
              {statusCfg.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default TaskReorderList;
