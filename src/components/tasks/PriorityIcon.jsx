import { ArrowDown, Minus, ArrowUp, ChevronsUp } from "lucide-react";
import { TASK_PRIORITY, TASK_PRIORITY_CONFIG } from "../../lib/constants";

const ICONS = { ArrowDown, Minus, ArrowUp, ChevronsUp };

const PriorityIcon = ({ priority = TASK_PRIORITY.MEDIUM, size = 13, showLabel = false }) => {
  const cfg = TASK_PRIORITY_CONFIG[priority] || TASK_PRIORITY_CONFIG[TASK_PRIORITY.MEDIUM];
  const Icon = ICONS[cfg.icon];
  return (
    <span className={`inline-flex items-center gap-1 ${cfg.color}`} title={`Priority: ${cfg.label}`}>
      <Icon size={size} strokeWidth={2.5} />
      {showLabel && <span className="text-xs font-medium">{cfg.label}</span>}
    </span>
  );
};

export default PriorityIcon;
