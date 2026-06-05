import { create } from "zustand";
import type { DailyStats } from "../types";
import { mockDailyStats } from "../services/mockData";

interface StatsStore {
  dailyStats: DailyStats[];
  period: "7d" | "14d" | "30d";

  setPeriod: (period: "7d" | "14d" | "30d") => void;
  getFilteredStats: () => DailyStats[];
  getCompletionRate: () => number;
  getAvgHeatFluxMargin: () => number;
  getAblationAccuracy: () => number;
}

export const useStatsStore = create<StatsStore>((set, get) => ({
  dailyStats: mockDailyStats,
  period: "30d",

  setPeriod: (period) => set({ period }),

  getFilteredStats: () => {
    const { dailyStats, period } = get();
    const days = period === "7d" ? 7 : period === "14d" ? 14 : 30;
    return dailyStats.slice(-days);
  },

  getCompletionRate: () => {
    const stats = get().getFilteredStats();
    if (stats.length === 0) return 0;
    const sum = stats.reduce((acc, s) => acc + s.completionRate, 0);
    return Math.round(sum / stats.length);
  },

  getAvgHeatFluxMargin: () => {
    const stats = get().getFilteredStats();
    if (stats.length === 0) return 0;
    const sum = stats.reduce((acc, s) => acc + s.avgHeatFluxMargin, 0);
    return Math.round(sum / stats.length);
  },

  getAblationAccuracy: () => {
    const stats = get().getFilteredStats();
    if (stats.length === 0) return 0;
    const sum = stats.reduce((acc, s) => acc + s.ablationPredictionAccuracy, 0);
    return Math.round(sum / stats.length);
  },
}));
