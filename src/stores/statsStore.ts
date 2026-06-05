import { create } from "zustand";
import type { DailyStats } from "../types";
import { api } from "../services/api";

interface StatsStore {
  dailyStats: DailyStats[];
  period: "7d" | "14d" | "30d";
  loading: boolean;

  fetchStats: () => Promise<void>;
  setPeriod: (period: "7d" | "14d" | "30d") => void;
  getFilteredStats: () => DailyStats[];
  getCompletionRate: () => number;
  getAvgHeatFluxMargin: () => number;
  getAblationAccuracy: () => number;
}

export const useStatsStore = create<StatsStore>((set, get) => ({
  dailyStats: [],
  period: "30d",
  loading: false,

  fetchStats: async () => {
    set({ loading: true });
    try {
      const days = get().period === "7d" ? 7 : get().period === "14d" ? 14 : 30;
      const stats = await api.stats.daily(days);
      set({ dailyStats: stats.map(mapApiStats), loading: false });
    } catch {
      set({ loading: false });
    }
  },

  setPeriod: (period) => {
    set({ period });
    get().fetchStats();
  },

  getFilteredStats: () => get().dailyStats,

  getCompletionRate: () => {
    const stats = get().dailyStats;
    if (stats.length === 0) return 0;
    const sum = stats.reduce((acc, s) => acc + s.completionRate, 0);
    return Math.round(sum / stats.length);
  },

  getAvgHeatFluxMargin: () => {
    const stats = get().dailyStats;
    if (stats.length === 0) return 0;
    const sum = stats.reduce((acc, s) => acc + s.avgHeatFluxMargin, 0);
    return Math.round(sum / stats.length);
  },

  getAblationAccuracy: () => {
    const stats = get().dailyStats;
    if (stats.length === 0) return 0;
    const sum = stats.reduce((acc, s) => acc + s.ablationPredictionAccuracy, 0);
    return Math.round(sum / stats.length);
  },
}));

function mapApiStats(s: any): DailyStats {
  return {
    id: s.id || "",
    date: s.date || "",
    completionRate: s.completionRate ?? 0,
    avgHeatFluxMargin: s.avgHeatFluxMargin ?? 0,
    ablationPredictionAccuracy: s.ablationPredictionAccuracy ?? 0,
    totalSimulations: s.totalSimulations ?? 0,
    completedSimulations: s.completedSimulations ?? 0,
  };
}
