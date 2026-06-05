import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Download,
  Eye,
  Plus,
  X,
  Filter,
  ChevronDown,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { mockReports } from "@/services/mockData";
import { useSimulationStore } from "@/stores/simulationStore";
import { formatDateTime, formatHeatFlux } from "@/utils/format";
import type { Report } from "@/types";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const statusConfig: Record<
  Report["status"],
  { label: string; color: string; bg: string }
> = {
  generating: { label: "生成中", color: "#F59E0B", bg: "rgba(245,158,11,0.15)" },
  ready: { label: "已完成", color: "#2ED573", bg: "rgba(46,213,115,0.15)" },
  failed: { label: "失败", color: "#FF4757", bg: "rgba(255,71,87,0.15)" },
};

const mockHeatFluxData = [
  { x: 0, stagnation: 2400, shoulder: 1800, flank: 950 },
  { x: 10, stagnation: 2200, shoulder: 1650, flank: 880 },
  { x: 20, stagnation: 1850, shoulder: 1400, flank: 720 },
  { x: 30, stagnation: 1500, shoulder: 1100, flank: 580 },
  { x: 40, stagnation: 1200, shoulder: 850, flank: 450 },
  { x: 50, stagnation: 950, shoulder: 650, flank: 350 },
  { x: 60, stagnation: 780, shoulder: 520, flank: 280 },
  { x: 70, stagnation: 650, shoulder: 420, flank: 220 },
  { x: 80, stagnation: 550, shoulder: 350, flank: 180 },
  { x: 90, stagnation: 480, shoulder: 300, flank: 150 },
  { x: 100, stagnation: 420, shoulder: 260, flank: 130 },
];

const mockAblationData = [
  { name: "C/SiC", rate: 0.012 },
  { name: "ZrB₂-SiC", rate: 0.008 },
  { name: "碳酚醛", rate: 0.035 },
  { name: "SiO₂气凝胶", rate: 0.001 },
  { name: "HfB₂-SiC", rate: 0.006 },
  { name: "PICA", rate: 0.022 },
];

const reynoldsOptions = [
  { label: "10⁶", value: 1e6 },
  { label: "10⁷", value: 1e7 },
  { label: "10⁸", value: 1e8 },
];

export default function Report() {
  const tasks = useSimulationStore((s) => s.tasks);

  const [reports, setReports] = useState<Report[]>(mockReports);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [previewReport, setPreviewReport] = useState<Report | null>(null);

  const [machRange, setMachRange] = useState<[number, number]>([5, 25]);
  const [aoaRange, setAoaRange] = useState<[number, number]>([0, 15]);
  const [reynoldsOrder, setReynoldsOrder] = useState<number>(1e7);
  const [exportFormat, setExportFormat] = useState<"CSV" | "HDF5">("CSV");

  const completedTasks = useMemo(
    () => tasks.filter((t) => t.status === "completed"),
    [tasks]
  );

  const tasksWithoutReport = useMemo(
    () =>
      completedTasks.filter(
        (t) => !reports.some((r) => r.taskId === t.id && r.status !== "failed")
      ),
    [completedTasks, reports]
  );

  const handleGenerateReport = useCallback(() => {
    if (!selectedTaskId) return;
    const task = tasks.find((t) => t.id === selectedTaskId);
    if (!task) return;
    const newReport: Report = {
      id: `r${Date.now()}`,
      taskId: task.id,
      taskName: task.name,
      pdfUrl: `/reports/${task.id}.pdf`,
      generatedAt: Date.now(),
      status: "generating",
    };
    setReports((prev) => [newReport, ...prev]);
    setShowGenerateModal(false);
    setSelectedTaskId("");
    setTimeout(() => {
      setReports((prev) =>
        prev.map((r) =>
          r.id === newReport.id ? { ...r, status: "ready" as const } : r
        )
      );
    }, 2500);
  }, [selectedTaskId, tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const machOk = t.machNumber >= machRange[0] && t.machNumber <= machRange[1];
      const aoaOk = t.angleOfAttack >= aoaRange[0] && t.angleOfAttack <= aoaRange[1];
      const reOrder = Math.floor(Math.log10(t.reynoldsNumber));
      const reOk = Math.pow(10, reOrder) === reynoldsOrder;
      return machOk && aoaOk && reOk;
    });
  }, [tasks, machRange, aoaRange, reynoldsOrder]);

  return (
    <motion.div
      className="min-h-screen bg-[#0A0E1A] p-6 space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={itemVariants}>
        <div className="rounded-xl border border-gray-800 bg-[#111827] p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-white text-lg font-semibold flex items-center gap-2">
              <FileText size={20} className="text-[#FF6B35]" />
              报告与导出
            </h2>
            <button
              onClick={() => setShowGenerateModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF6B35] text-white text-sm font-medium transition-all hover:bg-[#e55a25] hover:shadow-[0_0_12px_rgba(255,107,53,0.4)]"
            >
              <Plus size={16} />
              生成报告
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-gray-400 text-sm font-medium pb-3 pr-4">
                    任务名称
                  </th>
                  <th className="text-left text-gray-400 text-sm font-medium pb-3 pr-4">
                    生成时间
                  </th>
                  <th className="text-left text-gray-400 text-sm font-medium pb-3 pr-4">
                    状态
                  </th>
                  <th className="text-right text-gray-400 text-sm font-medium pb-3">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => {
                  const cfg = statusConfig[report.status];
                  return (
                    <tr
                      key={report.id}
                      className="border-b border-gray-800/50 hover:bg-[#0A0E1A]/50 transition-colors"
                    >
                      <td className="py-3 pr-4">
                        <span className="text-gray-200 text-sm">
                          {report.taskName}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="text-gray-400 text-sm font-mono">
                          {formatDateTime(report.generatedAt)}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
                          style={{
                            color: cfg.color,
                            backgroundColor: cfg.bg,
                          }}
                        >
                          {cfg.label}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {report.status === "ready" && (
                            <>
                              <button
                                onClick={() => setPreviewReport(report)}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-[#00D4FF] border border-[#00D4FF]/30 transition-all hover:border-[#00D4FF] hover:shadow-[0_0_8px_rgba(0,212,255,0.3)]"
                              >
                                <Eye size={14} />
                                预览
                              </button>
                              <button className="flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-[#FF6B35] border border-[#FF6B35]/30 transition-all hover:border-[#FF6B35] hover:shadow-[0_0_8px_rgba(255,107,53,0.3)]">
                                <Download size={14} />
                                下载
                              </button>
                            </>
                          )}
                          {report.status === "generating" && (
                            <span className="text-gray-500 text-xs">请稍候...</span>
                          )}
                          {report.status === "failed" && (
                            <button className="flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-[#FF4757] border border-[#FF4757]/30 transition-all hover:border-[#FF4757]">
                              重试
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {reports.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-500 text-sm">
                      暂无报告
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>

      <motion.div variants={itemVariants}>
        <div className="rounded-xl border border-gray-800 bg-[#111827] p-5">
          <h2 className="text-white text-lg font-semibold flex items-center gap-2 mb-5">
            <Filter size={20} className="text-[#00D4FF]" />
            全场数据导出
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-5">
            <div>
              <label className="block text-gray-400 text-sm mb-2">
                马赫数范围 ({machRange[0]} - {machRange[1]})
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={5}
                  max={25}
                  step={1}
                  value={machRange[0]}
                  onChange={(e) =>
                    setMachRange((prev) => [
                      Math.min(Number(e.target.value), prev[1]),
                      prev[1],
                    ])
                  }
                  className="flex-1 accent-[#FF6B35] h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                />
                <input
                  type="range"
                  min={5}
                  max={25}
                  step={1}
                  value={machRange[1]}
                  onChange={(e) =>
                    setMachRange((prev) => [
                      prev[0],
                      Math.max(Number(e.target.value), prev[0]),
                    ])
                  }
                  className="flex-1 accent-[#FF6B35] h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 text-sm mb-2">
                攻角范围 ({aoaRange[0]}° - {aoaRange[1]}°)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={1}
                  value={aoaRange[0]}
                  onChange={(e) =>
                    setAoaRange((prev) => [
                      Math.min(Number(e.target.value), prev[1]),
                      prev[1],
                    ])
                  }
                  className="flex-1 accent-[#00D4FF] h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                />
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={1}
                  value={aoaRange[1]}
                  onChange={(e) =>
                    setAoaRange((prev) => [
                      prev[0],
                      Math.max(Number(e.target.value), prev[0]),
                    ])
                  }
                  className="flex-1 accent-[#00D4FF] h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 text-sm mb-2">
                雷诺数量级
              </label>
              <div className="relative">
                <select
                  value={reynoldsOrder}
                  onChange={(e) => setReynoldsOrder(Number(e.target.value))}
                  className="w-full bg-[#0A0E1A] border border-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2.5 appearance-none focus:border-[#00D4FF] focus:outline-none transition-colors"
                >
                  {reynoldsOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 text-sm mb-2">
                导出格式
              </label>
              <div className="flex items-center gap-4 mt-1">
                {(["CSV", "HDF5"] as const).map((fmt) => (
                  <label
                    key={fmt}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <span
                      className="w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors"
                      style={{
                        borderColor:
                          exportFormat === fmt ? "#FF6B35" : "#4B5563",
                      }}
                    >
                      {exportFormat === fmt && (
                        <span className="w-2 h-2 rounded-full bg-[#FF6B35]" />
                      )}
                    </span>
                    <span
                      className="text-sm"
                      style={{
                        color:
                          exportFormat === fmt ? "#FF6B35" : "#9CA3AF",
                      }}
                    >
                      {fmt}
                    </span>
                    <input
                      type="radio"
                      name="exportFormat"
                      value={fmt}
                      checked={exportFormat === fmt}
                      onChange={() => setExportFormat(fmt)}
                      className="hidden"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 mb-5">
            <button className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B35] text-white text-sm font-medium transition-all hover:bg-[#e55a25] hover:shadow-[0_0_12px_rgba(255,107,53,0.4)]">
              <Download size={16} />
              导出数据
            </button>
            <span className="text-gray-500 text-sm">
              匹配 {filteredTasks.length} 条任务
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-gray-400 text-sm font-medium pb-3 pr-4">
                    任务名称
                  </th>
                  <th className="text-left text-gray-400 text-sm font-medium pb-3 pr-4">
                    马赫数
                  </th>
                  <th className="text-left text-gray-400 text-sm font-medium pb-3 pr-4">
                    攻角
                  </th>
                  <th className="text-left text-gray-400 text-sm font-medium pb-3 pr-4">
                    雷诺数
                  </th>
                  <th className="text-left text-gray-400 text-sm font-medium pb-3 pr-4">
                    驻点热流
                  </th>
                  <th className="text-left text-gray-400 text-sm font-medium pb-3">
                    壁面温度
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => (
                  <tr
                    key={task.id}
                    className="border-b border-gray-800/50 hover:bg-[#0A0E1A]/50 transition-colors"
                  >
                    <td className="py-3 pr-4">
                      <span className="text-gray-200 text-sm">{task.name}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="text-[#00D4FF] text-sm font-mono">
                        Ma {task.machNumber}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="text-gray-300 text-sm font-mono">
                        {task.angleOfAttack}°
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="text-gray-300 text-sm font-mono">
                        {task.reynoldsNumber.toExponential(1)}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="text-[#FF6B35] text-sm font-mono">
                        {formatHeatFlux(task.stagnationHeatFlux)}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className="text-gray-300 text-sm font-mono">
                        {task.wallTemperature} K
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredTasks.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500 text-sm">
                      无匹配数据
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showGenerateModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setShowGenerateModal(false);
              setSelectedTaskId("");
            }}
          >
            <motion.div
              className="bg-[#111827] border border-gray-700 rounded-xl p-6 w-full max-w-md mx-4"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-white text-lg font-semibold">生成报告</h3>
                <button
                  onClick={() => {
                    setShowGenerateModal(false);
                    setSelectedTaskId("");
                  }}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <p className="text-gray-400 text-sm mb-4">
                选择已完成的仿真任务来生成分析报告
              </p>
              <div className="relative mb-5">
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="w-full bg-[#0A0E1A] border border-gray-700 text-gray-200 text-sm rounded-lg px-3 py-2.5 appearance-none focus:border-[#FF6B35] focus:outline-none transition-colors"
                >
                  <option value="">-- 请选择任务 --</option>
                  {tasksWithoutReport.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setShowGenerateModal(false);
                    setSelectedTaskId("");
                  }}
                  className="px-4 py-2 rounded-lg text-gray-400 text-sm border border-gray-700 hover:border-gray-500 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleGenerateReport}
                  disabled={!selectedTaskId}
                  className="px-4 py-2 rounded-lg bg-[#FF6B35] text-white text-sm font-medium transition-all hover:bg-[#e55a25] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  确认生成
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {previewReport && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewReport(null)}
          >
            <motion.div
              className="bg-[#111827] border border-gray-700 rounded-xl w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-[#111827] border-b border-gray-800 p-5 flex items-center justify-between z-10">
                <h3 className="text-white text-lg font-semibold">
                  报告预览
                </h3>
                <button
                  onClick={() => setPreviewReport(null)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-8">
                <div className="text-center">
                  <h1 className="text-white text-xl font-bold mb-1">
                    {previewReport.taskName}
                  </h1>
                  <p className="text-gray-500 text-sm font-mono">
                    生成时间: {formatDateTime(previewReport.generatedAt)}
                  </p>
                </div>

                <div>
                  <h2 className="text-[#00D4FF] text-sm font-semibold mb-3 uppercase tracking-wider">
                    1. 马赫数等值线图
                  </h2>
                  <div className="bg-[#0A0E1A] rounded-lg border border-gray-800 h-52 flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-32 h-24 mx-auto mb-2 rounded bg-gradient-to-r from-blue-500 via-green-400 via-yellow-400 to-red-500 opacity-60" />
                      <p className="text-gray-500 text-xs">Mach Contour Plot</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-[#00D4FF] text-sm font-semibold mb-3 uppercase tracking-wider">
                    2. 温度场切片
                  </h2>
                  <div className="bg-[#0A0E1A] rounded-lg border border-gray-800 h-52 flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-32 h-24 mx-auto mb-2 rounded bg-gradient-to-b from-red-600 via-orange-400 to-blue-400 opacity-60" />
                      <p className="text-gray-500 text-xs">Temperature Field Slice</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-[#00D4FF] text-sm font-semibold mb-3 uppercase tracking-wider">
                    3. 热流密度曲线
                  </h2>
                  <div className="bg-[#0A0E1A] rounded-lg border border-gray-800 p-4">
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={mockHeatFluxData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
                        <XAxis
                          dataKey="x"
                          stroke="#6B7280"
                          tick={{ fontSize: 11 }}
                          label={{
                            value: "表面距离 (mm)",
                            position: "insideBottomRight",
                            offset: -5,
                            fill: "#6B7280",
                            fontSize: 11,
                          }}
                        />
                        <YAxis
                          stroke="#6B7280"
                          tick={{ fontSize: 11 }}
                          label={{
                            value: "kW/m²",
                            angle: -90,
                            position: "insideLeft",
                            fill: "#6B7280",
                            fontSize: 11,
                          }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#1F2937",
                            border: "1px solid #374151",
                            borderRadius: 8,
                            color: "#E5E7EB",
                            fontSize: 12,
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="stagnation"
                          stroke="#FF6B35"
                          strokeWidth={2}
                          dot={false}
                          name="驻点"
                        />
                        <Line
                          type="monotone"
                          dataKey="shoulder"
                          stroke="#00D4FF"
                          strokeWidth={2}
                          dot={false}
                          name="肩部"
                        />
                        <Line
                          type="monotone"
                          dataKey="flank"
                          stroke="#2ED573"
                          strokeWidth={2}
                          dot={false}
                          name="侧面"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div>
                  <h2 className="text-[#00D4FF] text-sm font-semibold mb-3 uppercase tracking-wider">
                    4. 材料烧蚀速率
                  </h2>
                  <div className="bg-[#0A0E1A] rounded-lg border border-gray-800 p-4">
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={mockAblationData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
                        <XAxis
                          dataKey="name"
                          stroke="#6B7280"
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis
                          stroke="#6B7280"
                          tick={{ fontSize: 11 }}
                          label={{
                            value: "mm/s",
                            angle: -90,
                            position: "insideLeft",
                            fill: "#6B7280",
                            fontSize: 11,
                          }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#1F2937",
                            border: "1px solid #374151",
                            borderRadius: 8,
                            color: "#E5E7EB",
                            fontSize: 12,
                          }}
                        />
                        <Bar
                          dataKey="rate"
                          fill="#FF6B35"
                          radius={[4, 4, 0, 0]}
                          name="烧蚀速率"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
