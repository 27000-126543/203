import type { TaskStatus } from "../types";
import { TASK_STATUS_FLOW } from "../types";

interface StateTransition {
  from: TaskStatus | null;
  to: TaskStatus;
  condition?: () => boolean;
}

const transitions: StateTransition[] = [
  { from: null, to: "pending" },
  { from: "pending", to: "mesh_generating" },
  { from: "mesh_generating", to: "flow_initializing" },
  { from: "mesh_generating", to: "error" },
  { from: "flow_initializing", to: "aero_thermal_computing" },
  { from: "aero_thermal_computing", to: "thermal_coupling" },
  { from: "aero_thermal_computing", to: "error" },
  { from: "thermal_coupling", to: "completed" },
  { from: "thermal_coupling", to: "error" },
  { from: "error", to: "pending" },
];

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return transitions.some((t) => t.from === from && t.to === to);
}

export function getNextStatus(current: TaskStatus): TaskStatus | null {
  const idx = TASK_STATUS_FLOW.indexOf(current);
  if (idx === -1 || idx >= TASK_STATUS_FLOW.length - 1) return null;
  return TASK_STATUS_FLOW[idx + 1];
}

export function getStatusIndex(status: TaskStatus): number {
  return TASK_STATUS_FLOW.indexOf(status);
}

export function getProgressPercent(status: TaskStatus): number {
  const idx = getStatusIndex(status);
  if (idx === -1) return 0;
  return Math.round((idx / (TASK_STATUS_FLOW.length - 1)) * 100);
}

export { TASK_STATUS_FLOW };
