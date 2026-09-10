import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Calculates the total cost for a task from its materials and assignees.
 * Single source of truth for cost rollup logic — use this everywhere.
 *
 * task.totalCost = sum(materials[].totalCost) + sum(assignees[].totalCost)
 */
export const calculateTaskCost = (materials = [], assignees = []) => {
  const materialsCost = materials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
  const assigneesCost = assignees.reduce((sum, a) => sum + (a.totalCost || 0), 0);
  return materialsCost + assigneesCost;
};
