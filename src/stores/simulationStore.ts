import { create } from "zustand";
import type { SimulationTask, TaskStatus, StatusLog } from "../types";
import { api } from "../services/api";

interface SimulationStore {
  tasks: SimulationTask[];
  selectedTaskId: string | null;
  statusLogs: StatusLog[];
  loading: boolean;

  fetchTasks: () => Promise<void>;
  selectTask: (id: string | null) => void;
  addTask: (data: any) => Promise<SimulationTask>;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  advanceTask: (id: string) => Promise<void>;
  updateTaskHeatFlux: (id: string, heatFlux: number, temp: number) => void;
  incrementExceedance: (id: string) => void;
  resetExceedance: (id: string) => void;
  pauseVehicle: (id: string) => void;
  unpauseVehicle: (id: string) => void;
  updateTaskThickness: (id: string, thickness: number) => Promise<void>;
  getTaskById: (id: string) => SimulationTask | undefined;
  getVehicleName: (vehicleId: string) => string;
  getTrajectoryName: (trajectoryId: string) => string;
  fetchStatusLogs: (taskId: string) => Promise<void>;
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  tasks: [],
  selectedTaskId: null,
  statusLogs: [],
  loading: false,

  fetchTasks: async () => {
    set({ loading: true });
    try {
      const tasks = await api.simulations.list();
      set({ tasks: tasks.map(mapApiTask), loading: false });
    } catch {
      set({ loading: false });
    }
  },

  selectTask: (id) => set({ selectedTaskId: id }),

  addTask: async (data) => {
    const result = await api.simulations.create(data);
    const mapped = mapApiTask(result);
    set((state) => ({ tasks: [mapped, ...state.tasks] }));
    return mapped;
  },

  updateTaskStatus: (id, status) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, status, updatedAt: Date.now() } : t
      ),
    })),

  advanceTask: async (id) => {
    try {
      const result = await api.simulations.advance(id);
      const mapped = mapApiTask(result);
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === id ? mapped : t)),
      }));
    } catch (e) {
      console.error("Advance failed:", e);
    }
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

  updateTaskThickness: async (id, thickness) => {
    try {
      const result = await api.simulations.updateThickness(id, thickness);
      const mapped = mapApiTask(result);
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === id ? mapped : t)),
      }));
    } catch (e) {
      console.error("Update thickness failed:", e);
    }
  },

  getTaskById: (id) => get().tasks.find((t) => t.id === id),

  getVehicleName: (vehicleId) => {
    const task = get().tasks.find((t) => t.vehicleId === vehicleId);
    return (task as any)?.vehicleName ?? "未知飞行器";
  },

  getTrajectoryName: (trajectoryId) => {
    const task = get().tasks.find((t) => t.trajectoryId === trajectoryId);
    return (task as any)?.trajectoryName ?? "未知轨迹";
  },

  fetchStatusLogs: async (taskId) => {
    try {
      const logs = await api.simulations.statusLogs(taskId);
      set({ statusLogs: logs });
    } catch {
      set({ statusLogs: [] });
    }
  },
}));

function mapApiTask(apiTask: any): SimulationTask {
  return {
    id: apiTask.id,
    name: apiTask.name || apiTask.taskName || "",
    vehicleId: apiTask.vehicleId || "",
    trajectoryId: apiTask.trajectoryId || "",
    status: apiTask.status,
    machNumber: apiTask.machNumber ?? 0,
    angleOfAttack: apiTask.angleOfAttack ?? 0,
    reynoldsNumber: apiTask.reynoldsNumber ?? 0,
    stagnationHeatFlux: apiTask.stagnationHeatFlux ?? 0,
    wallTemperature: apiTask.wallTemperature ?? 0,
    thermalProtectionThickness: apiTask.thermalProtectionThickness ?? 10,
    consecutiveExceedances: apiTask.consecutiveExceedances ?? 0,
    isPaused: apiTask.isPaused ?? false,
    createdAt: apiTask.createdAt ?? 0,
    updatedAt: apiTask.updatedAt ?? 0,
    vehicleName: apiTask.vehicleName,
    trajectoryName: apiTask.trajectoryName,
  } as SimulationTask & { vehicleName?: string; trajectoryName?: string };
}
