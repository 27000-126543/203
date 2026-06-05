import { create } from "zustand";
import type { Warning, WarningLevel, ApprovalStatus } from "../types";
import { mockWarnings } from "../services/mockData";

interface WarningStore {
  warnings: Warning[];
  filterLevel: WarningLevel | "all";

  setFilterLevel: (level: WarningLevel | "all") => void;
  addWarning: (warning: Warning) => void;
  reviewWarning: (id: string, status: ApprovalStatus, comment: string) => void;
  getWarningsByTask: (taskId: string) => Warning[];
  getPendingWarnings: () => Warning[];
  getWarningsByLevel: (level: WarningLevel) => Warning[];
}

export const useWarningStore = create<WarningStore>((set, get) => ({
  warnings: mockWarnings,
  filterLevel: "all",

  setFilterLevel: (level) => set({ filterLevel: level }),

  addWarning: (warning) =>
    set((state) => ({ warnings: [warning, ...state.warnings] })),

  reviewWarning: (id, status, comment) =>
    set((state) => ({
      warnings: state.warnings.map((w) =>
        w.id === id
          ? { ...w, designerReviewStatus: status, designerReviewComment: comment, designerReviewAt: Date.now() }
          : w
      ),
    })),

  getWarningsByTask: (taskId) => get().warnings.filter((w) => w.taskId === taskId),

  getPendingWarnings: () =>
    get().warnings.filter((w) => w.designerReviewStatus === "pending"),

  getWarningsByLevel: (level) => get().warnings.filter((w) => w.level === level),
}));
