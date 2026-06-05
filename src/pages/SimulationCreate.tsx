import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  Box,
  FileSpreadsheet,
  ChevronRight,
  ChevronLeft,
  Check,
} from "lucide-react";
import { useSimulationStore } from "@/stores/simulationStore";
import { api } from "@/services/api";

const STEPS = ["上传文件", "参数配置", "确认提交"];

interface VehicleItem { id: string; name: string; }
interface TrajectoryItem { id: string; name: string; }

interface FormData {
  geometryFile: string | null;
  trajectoryFile: string | null;
  vehicleId: string;
  trajectoryId: string;
  machNumber: number;
  angleOfAttack: number;
  reynoldsNumber: number;
  thermalProtectionThickness: number;
}

export default function SimulationCreate() {
  const navigate = useNavigate();
  const addTask = useSimulationStore((s) => s.addTask);

  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [trajectories, setTrajectories] = useState<TrajectoryItem[]>([]);

  useEffect(() => {
    api.vehicles.list().then(setVehicles).catch(() => {});
    api.trajectories.list().then(setTrajectories).catch(() => {});
  }, []);

  const [form, setForm] = useState<FormData>({
    geometryFile: null,
    trajectoryFile: null,
    vehicleId: "",
    trajectoryId: "",
    machNumber: 15,
    angleOfAttack: 5,
    reynoldsNumber: 2.5e7,
    thermalProtectionThickness: 10,
  });

  useEffect(() => {
    if (vehicles.length > 0 && !form.vehicleId) {
      setForm((prev) => ({ ...prev, vehicleId: vehicles[0].id }));
    }
  }, [vehicles, form.vehicleId]);

  useEffect(() => {
    if (trajectories.length > 0 && !form.trajectoryId) {
      setForm((prev) => ({ ...prev, trajectoryId: trajectories[0].id }));
    }
  }, [trajectories, form.trajectoryId]);

  const [step, setStep] = useState(0);
  const [dragOver, setDragOver] = useState<"geometry" | "trajectory" | null>(null);

  const updateForm = useCallback(
    <K extends keyof FormData>(key: K, value: FormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleFakeUpload = useCallback(
    (type: "geometry" | "trajectory") => {
      const fileName =
        type === "geometry" ? "HTV-2_model.stl" : "Ma15_trajectory.csv";
      updateForm(
        type === "geometry" ? "geometryFile" : "trajectoryFile",
        fileName
      );
    },
    [updateForm]
  );

  const handleSubmit = useCallback(async () => {
    const vehicle = vehicles.find((v) => v.id === form.vehicleId);
    const trajectory = trajectories.find((t) => t.id === form.trajectoryId);
    const vName = vehicle?.name ?? "未知飞行器";
    const tName = trajectory?.name ?? "未知轨迹";
    try {
      await addTask({
        name: `${vName} Ma${form.machNumber}攻角${form.angleOfAttack}度气动热仿真`,
        vehicleId: form.vehicleId,
        trajectoryId: form.trajectoryId,
        machNumber: form.machNumber,
        angleOfAttack: form.angleOfAttack,
        reynoldsNumber: form.reynoldsNumber,
        thermalProtectionThickness: form.thermalProtectionThickness,
      });
      navigate("/simulation");
    } catch (e) {
      console.error("Create task failed:", e);
    }
  }, [form, addTask, navigate, vehicles, trajectories]);

  const canProceed = () => {
    if (step === 0) return true;
    if (step === 1)
      return (
        form.machNumber >= 5 &&
        form.machNumber <= 25 &&
        form.angleOfAttack >= 0 &&
        form.angleOfAttack <= 15 &&
        form.reynoldsNumber > 0 &&
        form.thermalProtectionThickness >= 2 &&
        form.thermalProtectionThickness <= 30
      );
    return true;
  };

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: "#0A0E1A" }}>
      <div className="mx-auto max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-2xl font-bold text-white">新建模拟</h1>
          <p className="mt-1 text-sm text-gray-400">
            创建高超声速飞行器气动热仿真任务
          </p>
        </motion.div>

        <div className="mb-8 flex items-center justify-between">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold"
                  style={{
                    backgroundColor:
                      i <= step ? "#FF6B35" : "#1F2937",
                    color: i <= step ? "#fff" : "#6B7280",
                  }}
                >
                  {i < step ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    i + 1
                  )}
                </div>
                <span
                  className="text-sm font-medium"
                  style={{
                    color: i <= step ? "#FF6B35" : "#6B7280",
                  }}
                >
                  {label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className="mx-4 h-px w-16"
                  style={{
                    backgroundColor:
                      i < step ? "#FF6B35" : "#1F2937",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-2 gap-6">
                <div
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors ${
                    dragOver === "geometry"
                      ? "border-orange-500 bg-orange-500/10"
                      : form.geometryFile
                      ? "border-green-500/50"
                      : "border-gray-700 hover:border-gray-500"
                  }`}
                  style={{ backgroundColor: form.geometryFile ? "rgba(46,213,115,0.05)" : "#111827" }}
                  onClick={() => handleFakeUpload("geometry")}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver("geometry");
                  }}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(null);
                    handleFakeUpload("geometry");
                  }}
                >
                  <Box className="mb-3 h-10 w-10 text-gray-400" />
                  {form.geometryFile ? (
                    <>
                      <span className="text-sm font-medium text-green-400">
                        {form.geometryFile}
                      </span>
                      <span className="mt-1 text-xs text-gray-500">
                        点击重新上传
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-sm text-gray-300">
                        几何模型 (STL/STEP)
                      </span>
                      <span className="mt-1 text-xs text-gray-500">
                        拖拽或点击上传
                      </span>
                    </>
                  )}
                </div>

                <div
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors ${
                    dragOver === "trajectory"
                      ? "border-orange-500 bg-orange-500/10"
                      : form.trajectoryFile
                      ? "border-green-500/50"
                      : "border-gray-700 hover:border-gray-500"
                  }`}
                  style={{ backgroundColor: form.trajectoryFile ? "rgba(46,213,115,0.05)" : "#111827" }}
                  onClick={() => handleFakeUpload("trajectory")}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver("trajectory");
                  }}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(null);
                    handleFakeUpload("trajectory");
                  }}
                >
                  <FileSpreadsheet className="mb-3 h-10 w-10 text-gray-400" />
                  {form.trajectoryFile ? (
                    <>
                      <span className="text-sm font-medium text-green-400">
                        {form.trajectoryFile}
                      </span>
                      <span className="mt-1 text-xs text-gray-500">
                        点击重新上传
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-sm text-gray-300">
                        轨迹参数 (CSV/JSON)
                      </span>
                      <span className="mt-1 text-xs text-gray-500">
                        拖拽或点击上传
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm text-gray-400">
                    飞行器
                  </label>
                  <select
                    value={form.vehicleId}
                    onChange={(e) => updateForm("vehicleId", e.target.value)}
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white outline-none focus:border-gray-500"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm text-gray-400">
                    轨迹
                  </label>
                  <select
                    value={form.trajectoryId}
                    onChange={(e) => updateForm("trajectoryId", e.target.value)}
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white outline-none focus:border-gray-500"
                  >
                    {trajectories.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              className="space-y-5"
              style={{ backgroundColor: "#111827" }}
            >
              <div className="rounded-xl border border-gray-800 p-6 space-y-5">
                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="mb-1.5 block text-sm text-gray-400">
                      马赫数 (5–25)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={25}
                      step={0.1}
                      value={form.machNumber}
                      onChange={(e) =>
                        updateForm("machNumber", parseFloat(e.target.value) || 0)
                      }
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white outline-none focus:border-gray-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm text-gray-400">
                      攻角 (0–15°)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.1}
                      value={form.angleOfAttack}
                      onChange={(e) =>
                        updateForm(
                          "angleOfAttack",
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white outline-none focus:border-gray-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm text-gray-400">
                    雷诺数 (科学计数法)
                  </label>
                  <input
                    type="text"
                    value={form.reynoldsNumber.toExponential(2)}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!isNaN(val) && val > 0)
                        updateForm("reynoldsNumber", val);
                    }}
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white outline-none focus:border-gray-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm text-gray-400">
                    热防护层厚度 ({form.thermalProtectionThickness.toFixed(1)} mm)
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={30}
                    step={0.5}
                    value={form.thermalProtectionThickness}
                    onChange={(e) =>
                      updateForm(
                        "thermalProtectionThickness",
                        parseFloat(e.target.value)
                      )
                    }
                    className="w-full accent-orange-500"
                  />
                  <div className="mt-1 flex justify-between text-xs text-gray-500">
                    <span>2 mm</span>
                    <span>30 mm</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="mb-1.5 block text-sm text-gray-400">
                      飞行器
                    </label>
                    <select
                      value={form.vehicleId}
                      onChange={(e) => updateForm("vehicleId", e.target.value)}
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white outline-none focus:border-gray-500"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm text-gray-400">
                      轨迹
                    </label>
                    <select
                      value={form.trajectoryId}
                      onChange={(e) =>
                        updateForm("trajectoryId", e.target.value)
                      }
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white outline-none focus:border-gray-500"
                    >
                      {trajectories.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
            >
              <div className="rounded-xl border border-gray-800 p-6 space-y-4" style={{ backgroundColor: "#111827" }}>
                <h3 className="text-lg font-semibold text-white">确认提交</h3>
                <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
                  <div className="flex justify-between border-b border-gray-800 pb-2">
                    <span className="text-gray-400">几何模型</span>
                    <span className="text-white">
                      {form.geometryFile ?? "未上传"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-800 pb-2">
                    <span className="text-gray-400">轨迹参数</span>
                    <span className="text-white">
                      {form.trajectoryFile ?? "未上传"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-800 pb-2">
                    <span className="text-gray-400">飞行器</span>
                    <span className="text-white">
                      {vehicles.find((v) => v.id === form.vehicleId)?.name ??
                        "—"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-800 pb-2">
                    <span className="text-gray-400">轨迹</span>
                    <span className="text-white">
                      {trajectories.find((t) => t.id === form.trajectoryId)
                        ?.name ?? "—"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-800 pb-2">
                    <span className="text-gray-400">马赫数</span>
                    <span style={{ color: "#00D4FF" }}>
                      Ma {form.machNumber}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-800 pb-2">
                    <span className="text-gray-400">攻角</span>
                    <span style={{ color: "#00D4FF" }}>
                      {form.angleOfAttack}°
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-800 pb-2">
                    <span className="text-gray-400">雷诺数</span>
                    <span style={{ color: "#00D4FF" }}>
                      {form.reynoldsNumber.toExponential(2)}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-800 pb-2">
                    <span className="text-gray-400">热防护层厚度</span>
                    <span style={{ color: "#00D4FF" }}>
                      {form.thermalProtectionThickness.toFixed(1)} mm
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between">
          <button
            onClick={() => (step === 0 ? navigate("/simulation") : setStep(step - 1))}
            className="flex items-center gap-1 rounded-lg border border-gray-700 bg-gray-800 px-4 py-2 text-sm text-gray-300 transition-colors hover:bg-gray-700"
          >
            <ChevronLeft className="h-4 w-4" />
            {step === 0 ? "返回" : "上一步"}
          </button>

          {step < 2 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: "#FF6B35" }}
            >
              下一步
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              className="flex items-center gap-1 rounded-lg px-6 py-2 text-sm font-medium text-white transition-colors hover:opacity-90"
              style={{ backgroundColor: "#FF6B35" }}
            >
              <Upload className="h-4 w-4" />
              提交模拟
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
