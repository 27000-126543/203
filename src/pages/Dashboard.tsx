import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Flame,
  CheckCircle,
  Clock,
  AlertTriangle,
  Plus,
  FileText,
  ClipboardCheck,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useSimulationStore } from "@/stores/simulationStore";
import { useWarningStore } from "@/stores/warningStore";
import {
  STATUS_LABELS,
  STATUS_COLORS,
  WARNING_COLORS,
} from "@/types";
import type { TaskStatus, WarningLevel } from "@/types";
import { formatHeatFlux } from "@/utils/format";

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  return `${days}天前`;
}

export default function Dashboard() {
  const tasks = useSimulationStore((s) => s.tasks);
  const warnings = useWarningStore((s) => s.warnings);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayTimestamp = todayStart.getTime();

  const todaySimCount = tasks.filter(
    (t) => t.createdAt >= todayTimestamp
  ).length;

  const completedCount = tasks.filter(
    (t) => t.status === "completed"
  ).length;
  const completionRate =
    tasks.length > 0
      ? Math.round((completedCount / tasks.length) * 100)
      : 0;

  const pendingApprovalCount = warnings.filter(
    (w) => w.designerReviewStatus === "pending"
  ).length;

  const alertCount = warnings.filter(
    (w) => w.level === "red" && w.designerReviewStatus === "pending"
  ).length;

  const pieData = useMemo(() => {
    const statusOrder: TaskStatus[] = [
      "pending",
      "mesh_generating",
      "flow_initializing",
      "aero_thermal_computing",
      "thermal_coupling",
      "completed",
      "error",
    ];
    return statusOrder
      .map((status) => {
        const count = tasks.filter((t) => t.status === status).length;
        return { name: STATUS_LABELS[status], value: count, status, color: STATUS_COLORS[status] };
      })
      .filter((d) => d.value > 0);
  }, [tasks]);

  const recentWarnings = useMemo(
    () =>
      warnings
        .filter((w) => w.designerReviewStatus === "pending")
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 3),
    [warnings]
  );

  const metrics = [
    {
      label: "今日模拟数",
      value: todaySimCount,
      icon: Flame,
      accent: "#FF6B35",
      glow: "drop-shadow-[0_0_8px_rgba(255,107,53,0.6)]",
    },
    {
      label: "完成率",
      value: `${completionRate}%`,
      icon: CheckCircle,
      accent: "#2ED573",
      glow: "drop-shadow-[0_0_8px_rgba(46,213,115,0.6)]",
    },
    {
      label: "待审批",
      value: pendingApprovalCount,
      icon: Clock,
      accent: "#00D4FF",
      glow: "drop-shadow-[0_0_8px_rgba(0,212,255,0.6)]",
    },
    {
      label: "预警数",
      value: alertCount,
      icon: AlertTriangle,
      accent: "#FF4757",
      glow: "drop-shadow-[0_0_8px_rgba(255,71,87,0.6)]",
    },
  ];

  return (
    <motion.div
      className="min-h-screen bg-[#0A0E1A] p-6 space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={containerVariants}
      >
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <motion.div
              key={m.label}
              variants={itemVariants}
              whileHover={{ y: -2 }}
              className="rounded-xl border border-gray-800 bg-[#111827] p-5 flex items-center gap-4 transition-shadow hover:shadow-lg"
            >
              <div
                className={`flex items-center justify-center w-12 h-12 rounded-lg ${m.glow}`}
                style={{ backgroundColor: `${m.accent}18` }}
              >
                <Icon size={24} style={{ color: m.accent }} />
              </div>
              <div>
                <p className="text-gray-400 text-sm">{m.label}</p>
                <p
                  className="font-mono tracking-wider text-2xl font-bold"
                  style={{ color: m.accent }}
                >
                  {m.value}
                </p>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <motion.div
          variants={itemVariants}
          className="lg:col-span-3 rounded-xl border border-gray-800 bg-[#111827] p-5"
        >
          <h2 className="text-white text-lg font-semibold mb-4">
            任务状态分布
          </h2>
          <div className="flex items-center gap-6">
            <div className="relative w-48 h-48 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={72}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.status} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1F2937",
                      border: "1px solid #374151",
                      borderRadius: 8,
                      color: "#E5E7EB",
                      fontSize: 13,
                    }}
                    formatter={(value: number, name: string) => [
                      `${value} 个`,
                      name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <p className="font-mono tracking-wider text-2xl font-bold text-white">
                    {tasks.length}
                  </p>
                  <p className="text-gray-400 text-xs">总任务</p>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              {pieData.map((d) => (
                <div key={d.status} className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  <span className="text-gray-300 text-sm">{d.name}</span>
                  <span className="font-mono text-gray-400 text-sm ml-auto">
                    {d.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="lg:col-span-2 rounded-xl border border-gray-800 bg-[#111827] p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white text-lg font-semibold">最新预警</h2>
            <Link
              to="/warning"
              className="text-[#FF6B35] text-sm hover:underline"
            >
              查看全部
            </Link>
          </div>
          <div className="space-y-3">
            {recentWarnings.map((w) => (
              <Link
                key={w.id}
                to="/warning"
                className="flex items-start gap-3 p-3 rounded-lg bg-[#0A0E1A] hover:bg-[#0f1526] transition-colors"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0"
                  style={{
                    backgroundColor: WARNING_COLORS[w.level as WarningLevel],
                  }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-gray-200 text-sm truncate">
                    {w.taskName}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-gray-400 text-xs">
                      热流 {formatHeatFlux(w.heatFluxValue)}
                    </span>
                    <span className="text-gray-500 text-xs">
                      {timeAgo(w.createdAt)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
            {recentWarnings.length === 0 && (
              <p className="text-gray-500 text-sm text-center py-4">
                暂无预警
              </p>
            )}
          </div>
        </motion.div>
      </div>

      <motion.div variants={itemVariants}>
        <div className="rounded-xl border border-gray-800 bg-[#111827] p-5">
          <h2 className="text-white text-lg font-semibold mb-4">快捷操作</h2>
          <div className="flex flex-wrap gap-3">
            {[
              {
                label: "新建模拟",
                icon: Plus,
                to: "/simulation/create",
              },
              {
                label: "查看报告",
                icon: FileText,
                to: "/report",
              },
              {
                label: "审批待办",
                icon: ClipboardCheck,
                to: "/warning",
              },
            ].map((action) => {
              const ActionIcon = action.icon;
              return (
                <Link
                  key={action.to}
                  to={action.to}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#FF6B35]/40 text-[#FF6B35] text-sm font-medium transition-all hover:border-[#FF6B35] hover:shadow-[0_0_12px_rgba(255,107,53,0.3)]"
                >
                  <ActionIcon size={16} />
                  {action.label}
                </Link>
              );
            })}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
