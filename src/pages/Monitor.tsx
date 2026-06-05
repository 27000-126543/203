import { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Play,
  Pause,
  Gauge,
  Thermometer,
  Wind,
  Ruler,
  AlertTriangle,
} from "lucide-react";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { useSimulationStore } from "@/stores/simulationStore";
import { useWarningStore } from "@/stores/warningStore";
import { generateMonitoringData } from "@/services/mockData";
import { formatHeatFlux, formatTemperature, formatReynolds } from "@/utils/format";
import {
  STATUS_LABELS,
  STATUS_COLORS,
  TASK_STATUS_FLOW,
  WARNING_COLORS,
  WARNING_LABELS,
} from "@/types";
import type { TaskStatus, WarningLevel } from "@/types";

const HEAT_FLUX_THRESHOLD = 2800;
const TEMP_MIN = 0;
const TEMP_MAX = 3000;

function getTempColor(temp: number): string {
  if (temp < 1000) return "#2ED573";
  if (temp < 1800) return "#FFD93D";
  return "#FF4757";
}

function CustomHeatFluxTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-xs shadow-lg">
      <p className="text-gray-400">
        {label ? new Date(label).toLocaleTimeString("zh-CN") : ""}
      </p>
      <p className="font-medium text-orange-400">
        {formatHeatFlux(payload[0].value)}
      </p>
    </div>
  );
}

function CustomResidualTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-xs shadow-lg">
      <p className="text-gray-400">
        {label ? new Date(label).toLocaleTimeString("zh-CN") : ""}
      </p>
      <p className="font-medium text-info-blue">
        残差: {payload[0].value.toExponential(3)}
      </p>
    </div>
  );
}

export default function Monitor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getTaskById, advanceTask, pauseVehicle, unpauseVehicle } =
    useSimulationStore();
  const { getWarningsByTask } = useWarningStore();

  const task = getTaskById(id ?? "");

  const monitoringData = useMemo(() => generateMonitoringData(60), []);

  const warnings = getWarningsByTask(id ?? "");

  if (!task) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        style={{ backgroundColor: "#0A0E1A" }}
      >
        <div className="text-center">
          <p className="mb-4 text-xl text-gray-400">任务未找到</p>
          <button
            onClick={() => navigate("/simulation")}
            className="rounded-lg px-4 py-2 text-sm text-white transition-colors hover:opacity-90"
            style={{ backgroundColor: "#FF6B35" }}
          >
            返回模拟中心
          </button>
        </div>
      </div>
    );
  }

  const currentTemp = task.wallTemperature || monitoringData[monitoringData.length - 1]?.wallTemperature || 0;
  const tempRatio = Math.min(1, Math.max(0, currentTemp / TEMP_MAX));
  const circumference = 2 * Math.PI * 70;
  const dashOffset = circumference * (1 - tempRatio);
  const tempColor = getTempColor(currentTemp);

  const currentFlowIndex = TASK_STATUS_FLOW.indexOf(task.status);

  const handleAdvance = () => {
    if (task) advanceTask(task.id);
  };

  const handleTogglePause = () => {
    if (!task) return;
    if (task.isPaused) {
      unpauseVehicle(task.id);
    } else {
      pauseVehicle(task.id);
    }
  };

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: "#0A0E1A" }}>
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/simulation")}
              className="flex items-center gap-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-gray-700"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </button>
            <h1 className="text-2xl font-bold text-white">{task.name}</h1>
            <span
              className="rounded-full px-3 py-1 text-xs font-medium text-white"
              style={{ backgroundColor: STATUS_COLORS[task.status] }}
            >
              {STATUS_LABELS[task.status]}
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6 flex items-center gap-6 rounded-xl border border-gray-800 px-5 py-3"
          style={{ backgroundColor: "#111827" }}
        >
          <div className="flex items-center gap-2 text-sm">
            <Gauge className="h-4 w-4 text-accent-orange" />
            <span className="text-gray-400">马赫数</span>
            <span className="font-medium text-white">Ma {task.machNumber}</span>
          </div>
          <div className="h-4 w-px bg-gray-700" />
          <div className="flex items-center gap-2 text-sm">
            <Wind className="h-4 w-4 text-info-blue" />
            <span className="text-gray-400">攻角</span>
            <span className="font-medium text-white">{task.angleOfAttack}°</span>
          </div>
          <div className="h-4 w-px bg-gray-700" />
          <div className="flex items-center gap-2 text-sm">
            <Thermometer className="h-4 w-4 text-warning-yellow" />
            <span className="text-gray-400">Re</span>
            <span className="font-medium text-white">{formatReynolds(task.reynoldsNumber)}</span>
          </div>
          <div className="h-4 w-px bg-gray-700" />
          <div className="flex items-center gap-2 text-sm">
            <Ruler className="h-4 w-4 text-success-green" />
            <span className="text-gray-400">防热层厚度</span>
            <span className="font-medium text-white">{task.thermalProtectionThickness} mm</span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-xl border border-gray-800 p-4"
            style={{ backgroundColor: "#111827" }}
          >
            <h2 className="mb-3 text-sm font-medium text-gray-400">驻点热流密度</h2>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={monitoringData}>
                <defs>
                  <linearGradient id="heatFluxGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF6B35" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="#FF6B35" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="heatFluxDanger" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF4757" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#FF4757" stopOpacity={0.05} />
                  </linearGradient>
                  <clipPath id="clipAbove">
                    <rect x="0" y="0" width="10000" height={280 * (1 - HEAT_FLUX_THRESHOLD / 5000)} />
                  </clipPath>
                  <clipPath id="clipBelow">
                    <rect x="0" y={280 * (1 - HEAT_FLUX_THRESHOLD / 5000)} width="10000" height={280} />
                  </clipPath>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(v: number) => new Date(v).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}
                  stroke="#4B5563"
                  tick={{ fontSize: 10 }}
                />
                <YAxis
                  stroke="#4B5563"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v: number) => `${v}`}
                  label={{ value: "kW/m²", angle: -90, position: "insideLeft", style: { fill: "#6B7280", fontSize: 10 } }}
                  domain={[0, 5000]}
                />
                <Tooltip content={<CustomHeatFluxTooltip />} />
                <ReferenceLine
                  y={HEAT_FLUX_THRESHOLD}
                  stroke="#FF4757"
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                  label={{ value: "2800 kW/m²", position: "right", style: { fill: "#FF4757", fontSize: 10 } }}
                />
                <Area
                  dataKey="stagnationHeatFlux"
                  stroke="none"
                  fill="url(#heatFluxDanger)"
                  clipPath="url(#clipAbove)"
                />
                <Area
                  type="monotone"
                  dataKey="stagnationHeatFlux"
                  stroke="#FF6B35"
                  strokeWidth={2}
                  fill="url(#heatFluxGradient)"
                  clipPath="url(#clipBelow)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col gap-6"
          >
            <div
              className="flex items-center gap-6 rounded-xl border border-gray-800 p-5"
              style={{ backgroundColor: "#111827" }}
            >
              <div className="relative flex-shrink-0">
                <svg width="160" height="160" viewBox="0 0 160 160">
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    fill="none"
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    fill="none"
                    stroke={tempColor}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    transform="rotate(-90 80 80)"
                    style={{ transition: "stroke-dashoffset 0.5s ease, stroke 0.5s ease" }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className="text-3xl font-bold"
                    style={{ fontFamily: "Orbitron, monospace", color: tempColor }}
                  >
                    {formatTemperature(currentTemp)}
                  </span>
                  <span className="mt-1 text-xs text-gray-500">壁面温度</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <h2 className="text-sm font-medium text-gray-400">壁面温度监测</h2>
                <div className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full bg-success-green" />
                  <span className="text-gray-400">&lt; 1000 K</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full bg-warning-yellow" />
                  <span className="text-gray-400">1000 - 1800 K</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full bg-warning-red" />
                  <span className="text-gray-400">&gt; 1800 K</span>
                </div>
                {task.consecutiveExceedances > 0 && (
                  <div className="mt-1 rounded border border-warning-red/30 bg-warning-red/10 px-2 py-1 text-xs text-warning-red">
                    连续超限 {task.consecutiveExceedances} 次
                  </div>
                )}
              </div>
            </div>

            <div
              className="flex-1 rounded-xl border border-gray-800 p-4"
              style={{ backgroundColor: "#111827" }}
            >
              <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-400">
                <AlertTriangle className="h-4 w-4 text-warning-orange" />
                预警事件
              </h2>
              {warnings.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-600">暂无预警事件</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {warnings.map((w) => (
                    <div
                      key={w.id}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${
                        w.level === "red" ? "animate-border-pulse border-warning-red/60" : "border-gray-700"
                      }`}
                      style={{ backgroundColor: "rgba(17,24,39,0.8)" }}
                    >
                      <span
                        className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                        style={{ backgroundColor: WARNING_COLORS[w.level as WarningLevel] }}
                      />
                      <div className="flex-1 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-white">
                            {formatHeatFlux(w.heatFluxValue)}
                          </span>
                          <span className="text-gray-500">
                            超限 {(w.exceedRatio * 100 - 100).toFixed(0)}%
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                            style={{
                              backgroundColor: `${WARNING_COLORS[w.level as WarningLevel]}20`,
                              color: WARNING_COLORS[w.level as WarningLevel],
                            }}
                          >
                            {WARNING_LABELS[w.level as WarningLevel]}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-600">
                        {new Date(w.createdAt).toLocaleTimeString("zh-CN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="rounded-xl border border-gray-800 p-4"
            style={{ backgroundColor: "#111827" }}
          >
            <h2 className="mb-3 text-sm font-medium text-gray-400">收敛曲线</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={monitoringData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(v: number) => new Date(v).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}
                  stroke="#4B5563"
                  tick={{ fontSize: 10 }}
                />
                <YAxis
                  stroke="#4B5563"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v: number) => v.toExponential(0)}
                  scale="log"
                  domain={[1e-6, "auto"]}
                  label={{ value: "残差", angle: -90, position: "insideLeft", style: { fill: "#6B7280", fontSize: 10 } }}
                />
                <Tooltip content={<CustomResidualTooltip />} />
                <Line
                  type="monotone"
                  dataKey="residual"
                  stroke="#00D4FF"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="rounded-xl border border-gray-800 p-4"
            style={{ backgroundColor: "#111827" }}
          >
            <h2 className="mb-4 text-sm font-medium text-gray-400">仿真控制</h2>
            <div className="mb-4 flex gap-3">
              <button
                onClick={handleAdvance}
                disabled={task.status === "completed" || task.status === "error"}
                className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                style={{ backgroundColor: "#FF6B35" }}
              >
                <Play className="h-4 w-4" />
                推进计算
              </button>
              <button
                onClick={handleTogglePause}
                disabled={task.status === "completed" || task.status === "error" || task.status === "pending"}
                className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                  task.isPaused
                    ? "border-success-green/50 text-success-green hover:bg-success-green/10"
                    : "border-warning-yellow/50 text-warning-yellow hover:bg-warning-yellow/10"
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <Pause className="h-4 w-4" />
                {task.isPaused ? "恢复任务" : "暂停任务"}
              </button>
            </div>

            <div className="space-y-1">
              {TASK_STATUS_FLOW.map((step: TaskStatus, idx: number) => {
                const isActive = idx === currentFlowIndex;
                const isCompleted = idx < currentFlowIndex;
                const isPending = idx > currentFlowIndex;
                return (
                  <div key={step} className="flex items-center gap-3">
                    <div
                      className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${
                        isCompleted
                          ? "bg-success-green"
                          : isActive
                          ? "animate-pulse"
                          : "bg-gray-700"
                      }`}
                      style={
                        isActive
                          ? { backgroundColor: STATUS_COLORS[step] }
                          : undefined
                      }
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs ${
                            isCompleted
                              ? "text-success-green"
                              : isActive
                              ? "font-medium text-white"
                              : "text-gray-600"
                          }`}
                        >
                          {STATUS_LABELS[step]}
                        </span>
                        {isCompleted && (
                          <span className="text-[10px] text-success-green">✓</span>
                        )}
                        {isActive && (
                          <span
                            className="text-[10px]"
                            style={{ color: STATUS_COLORS[step] }}
                          >
                            进行中
                          </span>
                        )}
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-gray-800">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: isCompleted ? "100%" : isActive ? "50%" : "0%",
                            backgroundColor: isCompleted
                              ? "#2ED573"
                              : isActive
                              ? STATUS_COLORS[step]
                              : "transparent",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
