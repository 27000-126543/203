import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  XCircle,
  X,
  Shield,
} from "lucide-react";
import { useWarningStore } from "@/stores/warningStore";
import { useApprovalStore } from "@/stores/approvalStore";
import { useSimulationStore } from "@/stores/simulationStore";
import type { WarningLevel, Warning, ApprovalStatus } from "@/types";
import { WARNING_LABELS, WARNING_COLORS } from "@/types";
import { formatHeatFlux, formatDateTime } from "@/utils/format";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const FILTER_TABS: { label: string; value: WarningLevel | "all" }[] = [
  { label: "全部", value: "all" },
  { label: "黄色", value: "yellow" },
  { label: "橙色", value: "orange" },
  { label: "红色", value: "red" },
];

const REVIEW_STATUS_MAP: Record<ApprovalStatus, { label: string; color: string }> = {
  pending: { label: "待复核", color: "#FFD93D" },
  approved: { label: "已通过", color: "#2ED573" },
  rejected: { label: "已驳回", color: "#FF4757" },
};

const APPROVAL_LEVEL_MAP: Record<string, string> = {
  engineer: "一级验证",
  chief: "二级确认",
};

function ExceedRatioBar({ ratio, color }: { ratio: number; color: string }) {
  const clamped = Math.min(ratio, 2);
  const width = (clamped / 2) * 100;
  return (
    <div className="w-full h-1.5 rounded-full bg-gray-700/50 mt-1">
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: 0 }}
        animate={{ width: `${width}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
    </div>
  );
}

function ReviewModal({
  warning,
  onClose,
}: {
  warning: Warning;
  onClose: () => void;
}) {
  const [comment, setComment] = useState("");
  const [thicknessAdj, setThicknessAdj] = useState(0);

  const reviewWarning = useWarningStore((s) => s.reviewWarning);
  const updateTaskThickness = useSimulationStore((s) => s.updateTaskThickness);
  const resetExceedance = useSimulationStore((s) => s.resetExceedance);
  const task = useSimulationStore((s) => s.getTaskById(warning.taskId));

  const currentThickness = task?.thermalProtectionThickness ?? 0;
  const newThickness = currentThickness + thicknessAdj;

  const handleApprove = () => {
    reviewWarning(warning.id, "approved", comment);
    updateTaskThickness(warning.taskId, newThickness);
    resetExceedance(warning.taskId);
    onClose();
  };

  const handleReject = () => {
    reviewWarning(warning.id, "rejected", comment);
    onClose();
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full max-w-lg rounded-xl border border-gray-700 bg-[#111827] p-6 shadow-2xl"
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-white text-lg font-semibold">预警复核</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-3 mb-5">
          <div className="flex items-center gap-3">
            <span
              className="px-2 py-0.5 rounded text-xs font-medium"
              style={{
                backgroundColor: `${WARNING_COLORS[warning.level]}20`,
                color: WARNING_COLORS[warning.level],
              }}
            >
              {WARNING_LABELS[warning.level]}
            </span>
            <span className="text-white text-sm font-medium">
              {warning.taskName}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-[#0A0E1A] p-3">
              <p className="text-gray-400 text-xs mb-1">热流值</p>
              <p className="text-white font-mono text-sm">
                {formatHeatFlux(warning.heatFluxValue)}
              </p>
            </div>
            <div className="rounded-lg bg-[#0A0E1A] p-3">
              <p className="text-gray-400 text-xs mb-1">阈值</p>
              <p className="text-white font-mono text-sm">
                {formatHeatFlux(warning.thresholdValue)}
              </p>
            </div>
            <div className="rounded-lg bg-[#0A0E1A] p-3">
              <p className="text-gray-400 text-xs mb-1">超标比</p>
              <p
                className="font-mono text-sm font-medium"
                style={{ color: WARNING_COLORS[warning.level] }}
              >
                {(warning.exceedRatio * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <label className="text-gray-300 text-sm">防热层厚度调整</label>
            <span className="text-white font-mono text-sm">
              {currentThickness.toFixed(1)} + {thicknessAdj.toFixed(1)} ={" "}
              <span className="text-[#00D4FF]">{newThickness.toFixed(1)} mm</span>
            </span>
          </div>
          <input
            type="range"
            min={-10}
            max={10}
            step={0.5}
            value={thicknessAdj}
            onChange={(e) => setThicknessAdj(parseFloat(e.target.value))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer bg-gray-700 accent-[#00D4FF]"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>-10 mm</span>
            <span>+10 mm</span>
          </div>
        </div>

        <div className="mb-5">
          <label className="text-gray-300 text-sm block mb-2">复核意见</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-gray-700 bg-[#0A0E1A] text-gray-200 text-sm p-3 resize-none focus:outline-none focus:border-[#00D4FF] transition-colors"
            placeholder="请输入复核意见..."
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleApprove}
            className="flex-1 py-2.5 rounded-lg font-medium text-sm text-white bg-[#2ED573] hover:bg-[#27b863] transition-colors"
          >
            通过并调整
          </button>
          <button
            onClick={handleReject}
            className="flex-1 py-2.5 rounded-lg font-medium text-sm text-white bg-[#FF4757] hover:bg-[#e03e4d] transition-colors"
          >
            驳回
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function WarningPage() {
  const { warnings, filterLevel, setFilterLevel } = useWarningStore();
  const approvals = useApprovalStore((s) => s.approvals);

  const [selectedWarning, setSelectedWarning] = useState<Warning | null>(null);

  const filteredWarnings = useMemo(() => {
    if (filterLevel === "all") return warnings;
    return warnings.filter((w) => w.level === filterLevel);
  }, [warnings, filterLevel]);

  const approvalsGrouped = useMemo(() => {
    const groups: Record<string, typeof approvals> = {};
    for (const a of approvals) {
      if (!groups[a.taskId]) groups[a.taskId] = [];
      groups[a.taskId].push(a);
    }
    return groups;
  }, [approvals]);

  return (
    <motion.div
      className="min-h-screen bg-[#0A0E1A] p-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.h1
        variants={itemVariants}
        className="text-white text-2xl font-bold mb-6"
      >
        预警与审批
      </motion.h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <div className="rounded-xl border border-gray-800 bg-[#111827] p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle size={18} className="text-[#FF6B35]" />
              <h2 className="text-white text-lg font-semibold">预警列表</h2>
              <span className="ml-auto text-gray-400 text-sm">
                {filteredWarnings.length} 条
              </span>
            </div>

            <div className="flex gap-2 mb-4">
              {FILTER_TABS.map((tab) => {
                const isActive = filterLevel === tab.value;
                const tabColor =
                  tab.value === "all"
                    ? "#00D4FF"
                    : WARNING_COLORS[tab.value as WarningLevel];
                return (
                  <button
                    key={tab.value}
                    onClick={() => setFilterLevel(tab.value)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? "text-white"
                        : "text-gray-400 bg-[#0A0E1A] hover:text-gray-200"
                    }`}
                    style={
                      isActive
                        ? { backgroundColor: `${tabColor}30`, color: tabColor }
                        : undefined
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
              <AnimatePresence mode="popLayout">
                {filteredWarnings.map((w) => {
                  const levelColor = WARNING_COLORS[w.level];
                  const review = REVIEW_STATUS_MAP[w.designerReviewStatus];
                  return (
                    <motion.div
                      key={w.id}
                      layout
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.3 }}
                      className="rounded-lg bg-[#0A0E1A] p-4 border-l-4"
                      style={{ borderLeftColor: levelColor }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-medium"
                          style={{
                            backgroundColor: `${levelColor}20`,
                            color: levelColor,
                          }}
                        >
                          {WARNING_LABELS[w.level]}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded text-xs font-medium"
                          style={{
                            backgroundColor: `${review.color}20`,
                            color: review.color,
                          }}
                        >
                          {review.label}
                        </span>
                      </div>

                      <p className="text-white text-sm font-medium mb-1.5">
                        {w.taskName}
                      </p>

                      <div className="flex items-baseline gap-2 text-xs mb-1">
                        <span className="text-gray-400">热流</span>
                        <span
                          className="font-mono font-medium"
                          style={{ color: levelColor }}
                        >
                          {formatHeatFlux(w.heatFluxValue)}
                        </span>
                        <span className="text-gray-500">/</span>
                        <span className="text-gray-400 font-mono">
                          {formatHeatFlux(w.thresholdValue)}
                        </span>
                        <span className="text-gray-500 ml-auto">
                          超标 {(w.exceedRatio * 100).toFixed(1)}%
                        </span>
                      </div>
                      <ExceedRatioBar ratio={w.exceedRatio} color={levelColor} />

                      <div className="flex items-center justify-between mt-3">
                        <span className="text-gray-500 text-xs">
                          {formatDateTime(w.createdAt)}
                        </span>
                        {w.designerReviewStatus === "pending" && (
                          <button
                            onClick={() => setSelectedWarning(w)}
                            className="px-3 py-1 rounded-md text-xs font-medium text-[#00D4FF] bg-[#00D4FF]/10 hover:bg-[#00D4FF]/20 transition-colors"
                          >
                            复核
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {filteredWarnings.length === 0 && (
                <p className="text-gray-500 text-sm text-center py-8">
                  暂无预警
                </p>
              )}
            </div>
          </div>
        </motion.div>

        <motion.div variants={itemVariants}>
          <div className="rounded-xl border border-gray-800 bg-[#111827] p-5">
            <div className="flex items-center gap-2 mb-4">
              <Shield size={18} className="text-[#00D4FF]" />
              <h2 className="text-white text-lg font-semibold">审批流程</h2>
            </div>

            <div className="space-y-6 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
              {Object.entries(approvalsGrouped).map(([taskId, taskApprovals]) => {
                const sorted = [...taskApprovals].sort((a, b) => {
                  const order = { engineer: 0, chief: 1 };
                  return order[a.level] - order[b.level];
                });
                return (
                  <div key={taskId}>
                    <p className="text-gray-300 text-sm font-medium mb-3">
                      {sorted[0]?.taskName ?? taskId}
                    </p>
                    <div className="relative ml-3 pl-6 border-l-2 border-gray-700/60 space-y-4">
                      {sorted.map((a, idx) => {
                        const isLast = idx === sorted.length - 1;
                        const isPending = a.status === "pending";
                        const Icon =
                          a.status === "approved"
                            ? CheckCircle
                            : a.status === "pending"
                            ? Clock
                            : XCircle;
                        const iconColor =
                          a.status === "approved"
                            ? "#2ED573"
                            : a.status === "pending"
                            ? "#FFD93D"
                            : "#FF4757";
                        return (
                          <div key={a.id} className="relative">
                            <div
                              className="absolute -left-[31px] top-0.5 w-5 h-5 rounded-full flex items-center justify-center"
                              style={{ backgroundColor: `${iconColor}20` }}
                            >
                              {isPending && isLast ? (
                                <motion.div
                                  animate={{ scale: [1, 1.3, 1] }}
                                  transition={{
                                    repeat: Infinity,
                                    duration: 1.5,
                                  }}
                                >
                                  <Icon
                                    size={14}
                                    style={{ color: iconColor }}
                                  />
                                </motion.div>
                              ) : (
                                <Icon size={14} style={{ color: iconColor }} />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-white text-sm">
                                  {a.approverName}
                                </span>
                                <span
                                  className="px-1.5 py-0.5 rounded text-xs"
                                  style={{
                                    backgroundColor: `${iconColor}15`,
                                    color: iconColor,
                                  }}
                                >
                                  {APPROVAL_LEVEL_MAP[a.level] ?? a.level}
                                </span>
                              </div>
                              {a.comment && (
                                <p className="text-gray-400 text-xs mt-0.5">
                                  {a.comment}
                                </p>
                              )}
                              <p className="text-gray-500 text-xs mt-0.5">
                                {formatDateTime(a.timestamp)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {Object.keys(approvalsGrouped).length === 0 && (
                <p className="text-gray-500 text-sm text-center py-8">
                  暂无审批记录
                </p>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedWarning && (
          <ReviewModal
            warning={selectedWarning}
            onClose={() => setSelectedWarning(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
