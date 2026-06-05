import { create } from "zustand";
import type { Warning, WarningLevel, ApprovalStatus } from "../types";
import { api } from "../services/api";

interface WarningStore {
  warnings: Warning[];
  filterLevel: WarningLevel | "all";
  loading: boolean;

  fetchWarnings: () => Promise<void>;
  setFilterLevel: (level: WarningLevel | "all") => void;
  addWarning: (warning: Warning) => void;
  reviewWarning: (id: string, status: ApprovalStatus, comment: string, newThickness?: number) => Promise<void>;
  getWarningsByTask: (taskId: string) => Warning[];
  getPendingWarnings: () => Warning[];
  getWarningsByLevel: (level: WarningLevel) => Warning[];
}

export const useWarningStore = create<WarningStore>((set, get) => ({
  warnings: [],
  filterLevel: "all",
  loading: false,

  fetchWarnings: async () => {
    set({ loading: true });
    try {
      const warnings = await api.warnings.list();
      set({ warnings: warnings.map(mapApiWarning), loading: false });
    } catch {
      set({ loading: false });
    }
  },

  setFilterLevel: (level) => set({ filterLevel: level }),

  addWarning: (warning) =>
    set((state) => ({ warnings: [warning, ...state.warnings] })),

  reviewWarning: async (id, status, comment, newThickness) => {
    try {
      await api.warnings.review(id, status, comment, newThickness);
      set((state) => ({
        warnings: state.warnings.map((w) =>
          w.id === id
            ? { ...w, designerReviewStatus: status, designerReviewComment: comment, designerReviewAt: Date.now() }
            : w
        ),
      }));
    } catch (e) {
      console.error("Review failed:", e);
    }
  },

  getWarningsByTask: (taskId) => get().warnings.filter((w) => w.taskId === taskId),

  getPendingWarnings: () =>
    get().warnings.filter((w) => w.designerReviewStatus === "pending"),

  getWarningsByLevel: (level) => get().warnings.filter((w) => w.level === level),
}));

function mapApiWarning(w: any): Warning {
  return {
    id: w.id,
    taskId: w.taskId,
    taskName: w.taskName || "",
    level: w.level,
    heatFluxValue: w.heatFluxValue ?? 0,
    thresholdValue: w.thresholdValue ?? 0,
    exceedRatio: w.exceedRatio ?? 1,
    designerReviewStatus: w.designerReviewStatus ?? "pending",
    designerReviewComment: w.designerReviewComment ?? "",
    designerReviewAt: w.designerReviewAt ?? null,
    createdAt: w.createdAt ?? 0,
  };
}
