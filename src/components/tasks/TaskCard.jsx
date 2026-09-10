import { useNavigate } from "react-router-dom";
import { TASK_STATUS, TASK_STATUS_CONFIG, TASK_PRIORITY } from "../../lib/constants";
import PriorityIcon from "./PriorityIcon";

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

const TaskCard = ({ task }) => {
  const navigate = useNavigate();
  const status = task.status || TASK_STATUS.TODO;
  const priority = task.priority || TASK_PRIORITY.MEDIUM;
  const statusCfg = TASK_STATUS_CONFIG[status];

  return (
    <div
      onClick={() => navigate(`/tasks/${task.id}`)}
      className="grid grid-cols-[4px_100px_1fr_2fr_100px] gap-3 items-center px-4 py-2.5 border-b border-border last:border-0 hover:bg-accent/40 cursor-pointer transition-colors"
    >
      {/* Status bar */}
      <span className={`w-0.5 h-4 rounded-full justify-self-center ${STATUS_BAR[status]}`} />

      {/* Priority */}
      <PriorityIcon priority={priority} showLabel />

      {/* Title */}
      <span className={`text-sm font-medium truncate ${
        status === TASK_STATUS.DONE ? "line-through text-muted-foreground" : "text-foreground"
      }`}>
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
};

export default TaskCard;
