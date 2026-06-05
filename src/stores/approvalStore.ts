import { create } from "zustand";
import type { Approval, ApprovalStatus } from "../types";
import { api } from "../services/api";

interface ApprovalStore {
  approvals: Approval[];
  loading: boolean;

  fetchApprovals: (taskId?: string) => Promise<void>;
  addApproval: (approval: Approval) => void;
  updateApprovalStatus: (id: string, status: ApprovalStatus, comment: string) => Promise<void>;
  getApprovalsByTask: (taskId: string) => Approval[];
  getPendingApprovals: () => Approval[];
}

export const useApprovalStore = create<ApprovalStore>((set, get) => ({
  approvals: [],
  loading: false,

  fetchApprovals: async (taskId) => {
    set({ loading: true });
    try {
      const approvals = await api.approvals.list(taskId);
      set({ approvals: approvals.map(mapApiApproval), loading: false });
    } catch {
      set({ loading: false });
    }
  },

  addApproval: (approval) =>
    set((state) => ({ approvals: [...state.approvals, approval] })),

  updateApprovalStatus: async (id, status, comment) => {
    try {
      await api.approvals.decide(id, status, comment);
      set((state) => ({
        approvals: state.approvals.map((a) =>
          a.id === id ? { ...a, status, comment, timestamp: Date.now() } : a
        ),
      }));
    } catch (e) {
      console.error("Approval decision failed:", e);
    }
  },

  getApprovalsByTask: (taskId) => get().approvals.filter((a) => a.taskId === taskId),

  getPendingApprovals: () => get().approvals.filter((a) => a.status === "pending"),
}));

function mapApiApproval(a: any): Approval {
  return {
    id: a.id,
    taskId: a.taskId,
    taskName: a.taskName || "",
    level: a.level,
    approverName: a.approverName || "",
    status: a.status,
    comment: a.comment || "",
    timestamp: a.timestamp ?? 0,
  };
}
