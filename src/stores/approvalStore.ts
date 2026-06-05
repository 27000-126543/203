import { create } from "zustand";
import type { Approval, ApprovalStatus } from "../types";
import { mockApprovals } from "../services/mockData";

interface ApprovalStore {
  approvals: Approval[];

  addApproval: (approval: Approval) => void;
  updateApprovalStatus: (id: string, status: ApprovalStatus, comment: string) => void;
  getApprovalsByTask: (taskId: string) => Approval[];
  getPendingApprovals: () => Approval[];
}

export const useApprovalStore = create<ApprovalStore>((set, get) => ({
  approvals: mockApprovals,

  addApproval: (approval) =>
    set((state) => ({ approvals: [...state.approvals, approval] })),

  updateApprovalStatus: (id, status, comment) =>
    set((state) => ({
      approvals: state.approvals.map((a) =>
        a.id === id ? { ...a, status, comment, timestamp: Date.now() } : a
      ),
    })),

  getApprovalsByTask: (taskId) => get().approvals.filter((a) => a.taskId === taskId),

  getPendingApprovals: () => get().approvals.filter((a) => a.status === "pending"),
}));
