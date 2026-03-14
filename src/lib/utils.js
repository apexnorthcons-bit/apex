import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Calculates the total cost for a task from its materials and labor.
 * Single source of truth for cost rollup logic — use this everywhere.
 *
 * task.totalCost = sum(materials[].totalCost) + sum(labor[].totalCost)
 */
export const calculateTaskCost = (materials = [], labor = []) => {
  const materialsCost = materials.reduce((sum, m) => sum + (m.totalCost || 0), 0);
  const laborCost = labor.reduce((sum, l) => sum + (l.totalCost || 0), 0);
  return materialsCost + laborCost;
};
