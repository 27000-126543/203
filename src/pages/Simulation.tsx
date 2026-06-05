import { useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Search, Eye, Activity } from "lucide-react";
import { useSimulationStore } from "@/stores/simulationStore";
import { STATUS_LABELS, STATUS_COLORS, type TaskStatus } from "@/types";
import { formatHeatFlux, formatTemperature } from "@/utils/format";

const COMPUTING_STATUSES: TaskStatus[] = [
  "mesh_generating",
  "flow_initializing",
  "aero_thermal_computing",
  "thermal_coupling",
];

const ALL_STATUSES: TaskStatus[] = [
  "pending",
  "mesh_generating",
  "flow_initializing",
  "aero_thermal_computing",
  "thermal_coupling",
  "completed",
  "error",
];

const PAGE_SIZE = 8;

export default function Simulation() {
  const navigate = useNavigate();
  const { tasks, getVehicleName, getTrajectoryName } = useSimulationStore();

  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (searchQuery && !t.name.toLowerCase().includes(searchQuery.toLowerCase()))
        return false;
      return true;
    });
  }, [tasks, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paged = filtered.slice(
    (safeCurrentPage - 1) * PAGE_SIZE,
    safeCurrentPage * PAGE_SIZE
  );

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: "#0A0E1A" }}>
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex items-center justify-between"
        >
          <h1 className="text-2xl font-bold text-white">模拟中心</h1>
          <button
            onClick={() => navigate("/simulation/create")}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90"
            style={{ backgroundColor: "#FF6B35" }}
          >
            <Plus className="h-4 w-4" />
            新建模拟
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-4 flex items-center gap-4"
        >
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as TaskStatus | "all");
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white outline-none focus:border-gray-500"
          >
            <option value="all">全部状态</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="搜索任务名称..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-700 bg-gray-800 py-2 pl-9 pr-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-gray-500"
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="overflow-hidden rounded-xl border border-gray-800"
          style={{ backgroundColor: "#111827" }}
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-left text-gray-400">
                <th className="px-4 py-3 font-medium">任务名称</th>
                <th className="px-4 py-3 font-medium">飞行器</th>
                <th className="px-4 py-3 font-medium">马赫数</th>
                <th className="px-4 py-3 font-medium">攻角</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">驻点热流</th>
                <th className="px-4 py-3 font-medium">壁面温度</th>
                <th className="px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((task) => {
                const isComputing = COMPUTING_STATUSES.includes(task.status);
                return (
                  <tr
                    key={task.id}
                    className="border-b border-gray-800/50 transition-colors hover:bg-gray-800/40"
                  >
                    <td className="px-4 py-3 text-white">{task.name}</td>
                    <td className="px-4 py-3 text-gray-300">
                      {getVehicleName(task.vehicleId)}
                    </td>
                    <td className="px-4 py-3 text-gray-300">Ma {task.machNumber}</td>
                    <td className="px-4 py-3 text-gray-300">{task.angleOfAttack}°</td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                        style={{ backgroundColor: STATUS_COLORS[task.status] }}
                      >
                        {STATUS_LABELS[task.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-300">
                      {task.stagnationHeatFlux > 0
                        ? formatHeatFlux(task.stagnationHeatFlux)
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-300">
                      {task.wallTemperature > 0
                        ? formatTemperature(task.wallTemperature)
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/simulation/${task.id}`}
                          className="flex items-center gap-1 rounded px-2 py-1 text-xs transition-colors hover:bg-gray-700"
                          style={{ color: "#00D4FF" }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          查看
                        </Link>
                        {isComputing && (
                          <Link
                            to={`/monitor/${task.id}`}
                            className="flex items-center gap-1 rounded px-2 py-1 text-xs transition-colors hover:bg-gray-700"
                            style={{ color: "#FF6B35" }}
                          >
                            <Activity className="h-3.5 w-3.5" />
                            监控
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {paged.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-500">
                    暂无匹配的任务
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </motion.div>

        {totalPages > 1 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-4 flex items-center justify-between text-sm text-gray-400"
          >
            <span>
              共 {filtered.length} 条记录，第 {safeCurrentPage}/{totalPages} 页
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage((p) => p - 1)}
                className="rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                上一页
              </button>
              <button
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                下一页
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
