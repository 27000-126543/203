import { useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
} from "recharts";
import { useStatsStore } from "@/stores/statsStore";
import { formatPercent } from "@/utils/format";
import type { DailyStats } from "@/types";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const PERIODS: { label: string; value: "7d" | "14d" | "30d" }[] = [
  { label: "7天", value: "7d" },
  { label: "14天", value: "14d" },
  { label: "30天", value: "30d" },
];

function CompletionCard({ value, stats }: { value: number; stats: DailyStats[] }) {
  const color = value > 80 ? "#2ED573" : value >= 60 ? "#FFD93D" : "#FF4757";
  const trend = stats.length >= 2 ? stats[stats.length - 1].completionRate - stats[stats.length - 2].completionRate : 0;
  const TrendIcon = trend >= 0 ? TrendingUp : TrendingDown;
  const trendColor = trend >= 0 ? "#2ED573" : "#FF4757";

  return (
    <motion.div variants={itemVariants} className="rounded-xl border border-gray-800 bg-[#111827] p-6 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-gray-400 text-sm">平均完成率</span>
        <div className="flex items-center gap-1" style={{ color: trendColor }}>
          <TrendIcon size={14} />
          <span className="text-xs font-mono">{Math.abs(trend)}%</span>
        </div>
      </div>
      <p className="font-orbitron text-4xl font-bold tracking-wider" style={{ color }}>
        {formatPercent(value)}
      </p>
      <div className="h-1.5 rounded-full bg-gray-800 overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </motion.div>
  );
}

function MarginCard({ value }: { value: number }) {
  const color = value > 20 ? "#2ED573" : value >= 10 ? "#FFD93D" : "#FF4757";

  return (
    <motion.div variants={itemVariants} className="rounded-xl border border-gray-800 bg-[#111827] p-6 flex flex-col gap-3">
      <span className="text-gray-400 text-sm">平均热流裕度</span>
      <p className="font-orbitron text-4xl font-bold tracking-wider" style={{ color }}>
        {formatPercent(value)}
      </p>
      <div className="flex items-center gap-1.5">
        <div className="flex-1 h-3 rounded-full bg-gray-800 overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 w-[10%] bg-[#FF4757]/20 rounded-l-full" />
          <div className="absolute inset-y-0 left-[10%] w-[10%] bg-[#FFD93D]/20" />
          <div className="absolute inset-y-0 left-[20%] right-0 bg-[#2ED573]/10" />
          <motion.div
            className="absolute inset-y-0 rounded-full"
            style={{ backgroundColor: color }}
            initial={{ width: 0 }}
            animate={{ width: `${value}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
      </div>
      <div className="flex justify-between text-[10px] text-gray-600">
        <span>危险 &lt;10%</span>
        <span>警告 10-20%</span>
        <span>安全 &gt;20%</span>
      </div>
    </motion.div>
  );
}

function AblationCard({ value }: { value: number }) {
  const color = value > 90 ? "#2ED573" : value >= 80 ? "#FFD93D" : "#FF4757";
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <motion.div variants={itemVariants} className="rounded-xl border border-gray-800 bg-[#111827] p-6 flex flex-col items-center gap-3">
      <span className="text-gray-400 text-sm self-start">烧蚀预测准确度</span>
      <div className="relative w-28 h-28">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#1F2937" strokeWidth="6" />
          <motion.circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-orbitron text-xl font-bold" style={{ color }}>
            {formatPercent(value)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

const tooltipStyle = {
  backgroundColor: "#1F2937",
  border: "1px solid #374151",
  borderRadius: 8,
  color: "#E5E7EB",
  fontSize: 13,
};

function CompletionChart({ data }: { data: DailyStats[] }) {
  const chartData = useMemo(
    () => data.map((d) => ({ date: d.date.slice(5), completionRate: d.completionRate })),
    [data]
  );

  return (
    <motion.div variants={itemVariants} className="rounded-xl border border-gray-800 bg-[#111827] p-5">
      <h3 className="text-white text-base font-semibold mb-4">模拟完成率趋势</h3>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="completionGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00D4FF" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#00D4FF" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
          <XAxis dataKey="date" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={{ stroke: "#1F2937" }} />
          <YAxis domain={[0, 100]} tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={{ stroke: "#1F2937" }} tickFormatter={(v: number) => `${v}%`} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, "完成率"]} />
          <ReferenceLine y={80} stroke="#2ED573" strokeDasharray="6 4" label={{ value: "80%", fill: "#2ED573", fontSize: 11 }} />
          <Area type="monotone" dataKey="completionRate" stroke="#00D4FF" strokeWidth={2} fill="url(#completionGrad)" />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

function MarginChart({ data }: { data: DailyStats[] }) {
  const chartData = useMemo(
    () => data.map((d) => ({ date: d.date.slice(5), margin: d.avgHeatFluxMargin })),
    [data]
  );
  const yMax = useMemo(() => Math.max(50, ...chartData.map((d) => d.margin)) + 5, [chartData]);

  return (
    <motion.div variants={itemVariants} className="rounded-xl border border-gray-800 bg-[#111827] p-5">
      <h3 className="text-white text-base font-semibold mb-4">热流裕度趋势</h3>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
          <XAxis dataKey="date" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={{ stroke: "#1F2937" }} />
          <YAxis domain={[0, yMax]} tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={{ stroke: "#1F2937" }} tickFormatter={(v: number) => `${v}%`} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, "热流裕度"]} />
          <ReferenceArea y1={20} y2={yMax} fill="#2ED573" fillOpacity={0.04} />
          <ReferenceArea y1={0} y2={10} fill="#FF4757" fillOpacity={0.06} />
          <ReferenceLine y={20} stroke="#2ED573" strokeDasharray="4 4" strokeOpacity={0.5} />
          <ReferenceLine y={10} stroke="#FF4757" strokeDasharray="4 4" strokeOpacity={0.5} />
          <Line type="monotone" dataKey="margin" stroke="#FF6B35" strokeWidth={2} dot={{ r: 3, fill: "#FF6B35" }} activeDot={{ r: 5, fill: "#FF6B35" }} />
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

function AblationChart({ data }: { data: DailyStats[] }) {
  const chartData = useMemo(
    () =>
      data.map((d) => ({
        date: d.date.slice(5),
        accuracy: d.ablationPredictionAccuracy,
        fill: d.ablationPredictionAccuracy > 90 ? "#2ED573" : d.ablationPredictionAccuracy >= 80 ? "#FFD93D" : "#FF4757",
      })),
    [data]
  );

  return (
    <motion.div variants={itemVariants} className="rounded-xl border border-gray-800 bg-[#111827] p-5">
      <h3 className="text-white text-base font-semibold mb-4">烧蚀预测准确度</h3>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
          <XAxis dataKey="date" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={{ stroke: "#1F2937" }} />
          <YAxis domain={[0, 100]} tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={{ stroke: "#1F2937" }} tickFormatter={(v: number) => `${v}%`} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, "准确度"]} />
          <ReferenceLine y={85} stroke="#FF6B35" strokeDasharray="6 4" label={{ value: "85%", fill: "#FF6B35", fontSize: 11 }} />
          <Bar dataKey="accuracy" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, idx) => (
              <Cell key={idx} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

function SimulationStatsChart({ data }: { data: DailyStats[] }) {
  const chartData = useMemo(
    () => data.map((d) => ({ date: d.date.slice(5), total: d.totalSimulations, completed: d.completedSimulations })),
    [data]
  );

  return (
    <motion.div variants={itemVariants} className="rounded-xl border border-gray-800 bg-[#111827] p-5">
      <h3 className="text-white text-base font-semibold mb-4">每日模拟统计</h3>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
          <XAxis dataKey="date" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={{ stroke: "#1F2937" }} />
          <YAxis tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={{ stroke: "#1F2937" }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="total" name="总模拟数" fill="#00D4FF" radius={[4, 4, 0, 0]} opacity={0.7} />
          <Line type="monotone" dataKey="completed" name="已完成" stroke="#2ED573" strokeWidth={2} dot={{ r: 3, fill: "#2ED573" }} />
        </ComposedChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

export default function Performance() {
  const period = useStatsStore((s) => s.period);
  const setPeriod = useStatsStore((s) => s.setPeriod);
  const getFilteredStats = useStatsStore((s) => s.getFilteredStats);
  const getCompletionRate = useStatsStore((s) => s.getCompletionRate);
  const getAvgHeatFluxMargin = useStatsStore((s) => s.getAvgHeatFluxMargin);
  const getAblationAccuracy = useStatsStore((s) => s.getAblationAccuracy);

  const stats = useMemo(() => getFilteredStats(), [getFilteredStats, period]);
  const completionRate = useMemo(() => getCompletionRate(), [getCompletionRate, period]);
  const avgMargin = useMemo(() => getAvgHeatFluxMargin(), [getAvgHeatFluxMargin, period]);
  const ablationAcc = useMemo(() => getAblationAccuracy(), [getAblationAccuracy, period]);

  return (
    <motion.div
      className="min-h-screen bg-[#0A0E1A] p-6 space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <h1 className="text-white text-2xl font-bold">性能看板</h1>
        <div className="flex gap-1 bg-[#111827] rounded-lg p-1 border border-gray-800">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                period === p.value
                  ? "bg-[#FF6B35] text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CompletionCard value={completionRate} stats={stats} />
        <MarginCard value={avgMargin} />
        <AblationCard value={ablationAcc} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CompletionChart data={stats} />
        <MarginChart data={stats} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AblationChart data={stats} />
        <SimulationStatsChart data={stats} />
      </div>
    </motion.div>
  );
}
