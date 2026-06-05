import { create } from "zustand";
import type { SimulationTask, TaskStatus, StatusLog } from "../types";
import { mockTasks, mockVehicles, mockTrajectories } from "../services/mockData";
import { getNextStatus } from "../engines/stateMachine";

interface SimulationStore {
  tasks: SimulationTask[];
  selectedTaskId: string | null;
  statusLogs: StatusLog[];

  selectTask: (id: string | null) => void;
  addTask: (task: SimulationTask) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  advanceTask: (id: string) => void;
  updateTaskHeatFlux: (id: string, heatFlux: number, temp: number) => void;
  incrementExceedance: (id: string) => void;
  resetExceedance: (id: string) => void;
  pauseVehicle: (id: string) => void;
  unpauseVehicle: (id: string) => void;
  updateTaskThickness: (id: string, thickness: number) => void;
  getTaskById: (id: string) => SimulationTask | undefined;
  getVehicleName: (vehicleId: string) => string;
  getTrajectoryName: (trajectoryId: string) => string;
}

const initialLogs: StatusLog[] = mockTasks.flatMap((task) => {
  const logs: StatusLog[] = [];
  const flowStatuses: TaskStatus[] = ["pending", "mesh_generating", "flow_initializing", "aero_thermal_computing", "thermal_coupling", "completed"];
  const currentIdx = flowStatuses.indexOf(task.status);
  if (task.status === "error") {
    logs.push({
      id: `${task.id}-log-0`,
      taskId: task.id,
      fromStatus: null,
      toStatus: "pending",
      timestamp: task.createdAt,
      message: "任务创建",
    });
    logs.push({
      id: `${task.id}-log-1`,
      taskId: task.id,
      fromStatus: "pending",
      toStatus: "error",
      timestamp: task.updatedAt,
      message: "计算异常",
    });
  } else {
    for (let i = 0; i <= currentIdx; i++) {
      logs.push({
        id: `${task.id}-log-${i}`,
        taskId: task.id,
        fromStatus: i === 0 ? null : flowStatuses[i - 1],
        toStatus: flowStatuses[i],
        timestamp: task.createdAt + i * 3600000,
        message: i === 0 ? "任务创建" : `自动流转至${flowStatuses[i]}`,
      });
    }
  }
  return logs;
});

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  tasks: mockTasks,
  selectedTaskId: null,
  statusLogs: initialLogs,

  selectTask: (id) => set({ selectedTaskId: id }),

  addTask: (task) =>
    set((state) => ({
      tasks: [task, ...state.tasks],
      statusLogs: [
        {
          id: `${task.id}-log-0`,
          taskId: task.id,
          fromStatus: null,
          toStatus: "pending",
          timestamp: task.createdAt,
          message: "任务创建",
        },
        ...state.statusLogs,
      ],
    })),

  updateTaskStatus: (id, status) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, status, updatedAt: Date.now() } : t
      ),
      statusLogs: [
        ...state.statusLogs,
        {
          id: `${id}-log-${Date.now()}`,
          taskId: id,
          fromStatus: state.tasks.find((t) => t.id === id)?.status ?? null,
          toStatus: status,
          timestamp: Date.now(),
          message: `状态变更: ${status}`,
        },
      ],
    })),

  advanceTask: (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const next = getNextStatus(task.status);
    if (!next) return;
    get().updateTaskStatus(id, next);
  },

  updateTaskHeatFlux: (id, heatFlux, temp) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id
          ? { ...t, stagnationHeatFlux: heatFlux, wallTemperature: temp, updatedAt: Date.now() }
          : t
      ),
    })),

  incrementExceedance: (id) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id
          ? { ...t, consecutiveExceedances: t.consecutiveExceedances + 1, updatedAt: Date.now() }
          : t
      ),
    })),

  resetExceedance: (id) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, consecutiveExceedances: 0, updatedAt: Date.now() } : t
      ),
    })),

  pauseVehicle: (id) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, isPaused: true, updatedAt: Date.now() } : t
      ),
    })),

  unpauseVehicle: (id) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, isPaused: false, updatedAt: Date.now() } : t
      ),
    })),

  updateTaskThickness: (id, thickness) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id
          ? { ...t, thermalProtectionThickness: thickness, updatedAt: Date.now() }
          : t
      ),
    })),

  getTaskById: (id) => get().tasks.find((t) => t.id === id),

  getVehicleName: (vehicleId) =>
    mockVehicles.find((v) => v.id === vehicleId)?.name ?? "未知飞行器",

  getTrajectoryName: (trajectoryId) =>
    mockTrajectories.find((t) => t.id === trajectoryId)?.name ?? "未知轨迹",
}));
