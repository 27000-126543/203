import type {
  SimulationTask,
  VehicleModel,
  TrajectoryParams,
  Material,
  User,
  DailyStats,
  Warning,
  Approval,
  Report,
  Recommendation,
} from "../types";

const now = Date.now();
const day = 86400000;

export const mockUsers: User[] = [
  { id: "u1", name: "张伟", role: "气动热工程师", avatar: "ZW" },
  { id: "u2", name: "李明", role: "热防护设计师", avatar: "LM" },
  { id: "u3", name: "王芳", role: "热防护总师", avatar: "WF" },
  { id: "u4", name: "刘洋", role: "结构设计工程师", avatar: "LY" },
  { id: "u5", name: "陈刚", role: "首席科学家", avatar: "CG" },
];

export const mockVehicles: VehicleModel[] = [
  { id: "v1", name: "HTV-2 高超声速滑翔体", fileName: "HTV-2.stl", fileType: "STL", fileSize: 24576000, uploadedAt: "2025-12-01" },
  { id: "v2", name: "X-51A 乘波体", fileName: "X-51A.step", fileType: "STEP", fileSize: 18350080, uploadedAt: "2025-12-15" },
  { id: "v3", name: "CAV-L 通用飞行器", fileName: "CAV-L.stl", fileType: "STL", fileSize: 31457280, uploadedAt: "2026-01-10" },
  { id: "v4", name: "FH-1 高超声速巡航体", fileName: "FH-1.step", fileType: "STEP", fileSize: 20971520, uploadedAt: "2026-02-05" },
];

export const mockTrajectories: TrajectoryParams[] = [
  { id: "t1", name: "Ma15_30km_5deg", fileName: "Ma15_30km.csv", machMin: 14, machMax: 16, altitudeMin: 28000, altitudeMax: 32000, angleOfAttack: 5 },
  { id: "t2", name: "Ma20_40km_8deg", fileName: "Ma20_40km.json", machMin: 19, machMax: 21, altitudeMin: 38000, altitudeMax: 42000, angleOfAttack: 8 },
  { id: "t3", name: "Ma8_25km_3deg", fileName: "Ma8_25km.csv", machMin: 7, machMax: 9, altitudeMin: 23000, altitudeMax: 27000, angleOfAttack: 3 },
  { id: "t4", name: "Ma12_35km_6deg", fileName: "Ma12_35km.json", machMin: 11, machMax: 13, altitudeMin: 33000, altitudeMax: 37000, angleOfAttack: 6 },
];

export const mockMaterials: Material[] = [
  { id: "m1", name: "C/SiC复合材料", category: "陶瓷基复合材料", maxTempThreshold: 1923, heatFluxThreshold: 2800, ablationRate: 0.012, density: 2100, thermalConductivity: 25, specificHeat: 800 },
  { id: "m2", name: "ZrB2-SiC超高温陶瓷", category: "超高温陶瓷", maxTempThreshold: 2473, heatFluxThreshold: 4500, ablationRate: 0.008, density: 5680, thermalConductivity: 60, specificHeat: 450 },
  { id: "m3", name: "碳酚醛烧蚀材料", category: "烧蚀防热材料", maxTempThreshold: 1673, heatFluxThreshold: 1500, ablationRate: 0.035, density: 1450, thermalConductivity: 0.8, specificHeat: 1200 },
  { id: "m4", name: "SiO2气凝胶隔热瓦", category: "隔热材料", maxTempThreshold: 1273, heatFluxThreshold: 600, ablationRate: 0.001, density: 180, thermalConductivity: 0.02, specificHeat: 900 },
  { id: "m5", name: "HfB2-SiC超高温陶瓷", category: "超高温陶瓷", maxTempThreshold: 2673, heatFluxThreshold: 5200, ablationRate: 0.006, density: 10200, thermalConductivity: 70, specificHeat: 380 },
  { id: "m6", name: "PICA柔性防热层", category: "烧蚀防热材料", maxTempThreshold: 2073, heatFluxThreshold: 3200, ablationRate: 0.022, density: 270, thermalConductivity: 0.08, specificHeat: 1500 },
];

export const mockTasks: SimulationTask[] = [
  {
    id: "sim001", name: "HTV-2 Ma15攻角5度气动热仿真", vehicleId: "v1", trajectoryId: "t1",
    status: "completed", machNumber: 15, angleOfAttack: 5, reynoldsNumber: 2.8e7,
    stagnationHeatFlux: 2350, wallTemperature: 1820, thermalProtectionThickness: 12,
    consecutiveExceedances: 0, isPaused: false,
    createdAt: now - 5 * day, updatedAt: now - 4 * day,
  },
  {
    id: "sim002", name: "X-51A Ma20攻角8度气动热仿真", vehicleId: "v2", trajectoryId: "t2",
    status: "aero_thermal_computing", machNumber: 20, angleOfAttack: 8, reynoldsNumber: 4.5e7,
    stagnationHeatFlux: 3800, wallTemperature: 2150, thermalProtectionThickness: 15,
    consecutiveExceedances: 1, isPaused: false,
    createdAt: now - 2 * day, updatedAt: now - 3600000,
  },
  {
    id: "sim003", name: "CAV-L Ma8攻角3度气动热仿真", vehicleId: "v3", trajectoryId: "t3",
    status: "thermal_coupling", machNumber: 8, angleOfAttack: 3, reynoldsNumber: 1.2e7,
    stagnationHeatFlux: 680, wallTemperature: 980, thermalProtectionThickness: 8,
    consecutiveExceedances: 0, isPaused: false,
    createdAt: now - 1 * day, updatedAt: now - 7200000,
  },
  {
    id: "sim004", name: "FH-1 Ma12攻角6度气动热仿真", vehicleId: "v4", trajectoryId: "t4",
    status: "mesh_generating", machNumber: 12, angleOfAttack: 6, reynoldsNumber: 3.1e7,
    stagnationHeatFlux: 0, wallTemperature: 0, thermalProtectionThickness: 10,
    consecutiveExceedances: 0, isPaused: false,
    createdAt: now - 1800000, updatedAt: now - 900000,
  },
  {
    id: "sim005", name: "HTV-2 Ma15攻角8度气动热仿真", vehicleId: "v1", trajectoryId: "t2",
    status: "pending", machNumber: 15, angleOfAttack: 8, reynoldsNumber: 2.8e7,
    stagnationHeatFlux: 0, wallTemperature: 0, thermalProtectionThickness: 12,
    consecutiveExceedances: 0, isPaused: false,
    createdAt: now - 600000, updatedAt: now - 600000,
  },
  {
    id: "sim006", name: "X-51A Ma20攻角3度气动热仿真", vehicleId: "v2", trajectoryId: "t3",
    status: "error", machNumber: 20, angleOfAttack: 3, reynoldsNumber: 4.5e7,
    stagnationHeatFlux: 0, wallTemperature: 0, thermalProtectionThickness: 15,
    consecutiveExceedances: 0, isPaused: false,
    createdAt: now - 3 * day, updatedAt: now - 2.5 * day,
  },
  {
    id: "sim007", name: "CAV-L Ma12攻角6度气动热仿真", vehicleId: "v3", trajectoryId: "t4",
    status: "flow_initializing", machNumber: 12, angleOfAttack: 6, reynoldsNumber: 1.2e7,
    stagnationHeatFlux: 0, wallTemperature: 0, thermalProtectionThickness: 10,
    consecutiveExceedances: 0, isPaused: false,
    createdAt: now - 2 * 3600000, updatedAt: now - 3600000,
  },
  {
    id: "sim008", name: "FH-1 Ma8攻角5度气动热仿真", vehicleId: "v4", trajectoryId: "t1",
    status: "completed", machNumber: 8, angleOfAttack: 5, reynoldsNumber: 3.1e7,
    stagnationHeatFlux: 580, wallTemperature: 850, thermalProtectionThickness: 6,
    consecutiveExceedances: 0, isPaused: false,
    createdAt: now - 7 * day, updatedAt: now - 6 * day,
  },
  {
    id: "sim009", name: "HTV-2 Ma20攻角5度气动热仿真", vehicleId: "v1", trajectoryId: "t2",
    status: "aero_thermal_computing", machNumber: 20, angleOfAttack: 5, reynoldsNumber: 2.8e7,
    stagnationHeatFlux: 4100, wallTemperature: 2380, thermalProtectionThickness: 15,
    consecutiveExceedances: 2, isPaused: false,
    createdAt: now - 1.5 * day, updatedAt: now - 1800000,
  },
  {
    id: "sim010", name: "X-51A Ma15攻角6度气动热仿真", vehicleId: "v2", trajectoryId: "t4",
    status: "completed", machNumber: 15, angleOfAttack: 6, reynoldsNumber: 4.5e7,
    stagnationHeatFlux: 2100, wallTemperature: 1650, thermalProtectionThickness: 14,
    consecutiveExceedances: 0, isPaused: false,
    createdAt: now - 10 * day, updatedAt: now - 9 * day,
  },
];

export const mockWarnings: Warning[] = [
  {
    id: "w1", taskId: "sim002", taskName: "X-51A Ma20攻角8度气动热仿真",
    level: "orange", heatFluxValue: 3800, thresholdValue: 2800, exceedRatio: 1.36,
    designerReviewStatus: "pending", designerReviewComment: "", designerReviewAt: null,
    createdAt: now - 3600000,
  },
  {
    id: "w2", taskId: "sim009", taskName: "HTV-2 Ma20攻角5度气动热仿真",
    level: "red", heatFluxValue: 4100, thresholdValue: 2800, exceedRatio: 1.46,
    designerReviewStatus: "pending", designerReviewComment: "", designerReviewAt: null,
    createdAt: now - 1800000,
  },
  {
    id: "w3", taskId: "sim009", taskName: "HTV-2 Ma20攻角5度气动热仿真",
    level: "orange", heatFluxValue: 3200, thresholdValue: 2800, exceedRatio: 1.14,
    designerReviewStatus: "approved", designerReviewComment: "已调整防热层厚度，重新计算", designerReviewAt: now - 7200000,
    createdAt: now - 3 * 3600000,
  },
  {
    id: "w4", taskId: "sim001", taskName: "HTV-2 Ma15攻角5度气动热仿真",
    level: "yellow", heatFluxValue: 2400, thresholdValue: 2200, exceedRatio: 1.09,
    designerReviewStatus: "approved", designerReviewComment: "在安全裕度范围内，无需调整", designerReviewAt: now - 4 * day + 3600000,
    createdAt: now - 4 * day + 1800000,
  },
  {
    id: "w5", taskId: "sim009", taskName: "HTV-2 Ma20攻角5度气动热仿真",
    level: "red", heatFluxValue: 4500, thresholdValue: 2800, exceedRatio: 1.61,
    designerReviewStatus: "pending", designerReviewComment: "", designerReviewAt: null,
    createdAt: now - 600000,
  },
];

export const mockApprovals: Approval[] = [
  {
    id: "a1", taskId: "sim001", taskName: "HTV-2 Ma15攻角5度气动热仿真",
    level: "engineer", approverName: "张伟", status: "approved",
    comment: "计算结果合理，驻点热流与参考数据一致", timestamp: now - 4 * day + 7200000,
  },
  {
    id: "a2", taskId: "sim001", taskName: "HTV-2 Ma15攻角5度气动热仿真",
    level: "chief", approverName: "王芳", status: "approved",
    comment: "热防护方案可行，同意推送结构组", timestamp: now - 4 * day + 10800000,
  },
  {
    id: "a3", taskId: "sim008", taskName: "FH-1 Ma8攻角5度气动热仿真",
    level: "engineer", approverName: "张伟", status: "approved",
    comment: "低马赫数工况，结果正常", timestamp: now - 6 * day + 7200000,
  },
  {
    id: "a4", taskId: "sim008", taskName: "FH-1 Ma8攻角5度气动热仿真",
    level: "chief", approverName: "王芳", status: "approved",
    comment: "通过", timestamp: now - 6 * day + 10800000,
  },
  {
    id: "a5", taskId: "sim010", taskName: "X-51A Ma15攻角6度气动热仿真",
    level: "engineer", approverName: "张伟", status: "approved",
    comment: "中等马赫数结果可信", timestamp: now - 9 * day + 7200000,
  },
  {
    id: "a6", taskId: "sim010", taskName: "X-51A Ma15攻角6度气动热仿真",
    level: "chief", approverName: "王芳", status: "pending",
    comment: "", timestamp: now - 9 * day + 10800000,
  },
];

export const mockReports: Report[] = [
  { id: "r1", taskId: "sim001", taskName: "HTV-2 Ma15攻角5度气动热仿真", pdfUrl: "/reports/sim001.pdf", generatedAt: now - 4 * day, status: "ready" },
  { id: "r2", taskId: "sim008", taskName: "FH-1 Ma8攻角5度气动热仿真", pdfUrl: "/reports/sim008.pdf", generatedAt: now - 6 * day, status: "ready" },
  { id: "r3", taskId: "sim010", taskName: "X-51A Ma15攻角6度气动热仿真", pdfUrl: "/reports/sim010.pdf", generatedAt: now - 9 * day, status: "ready" },
];

export const mockRecommendations: Recommendation[] = [
  {
    id: "rec1", vehicleId: "v1", taskId: "sim009", taskName: "HTV-2 Ma20攻角5度气动热仿真",
    materialCombo: { outer: "ZrB2-SiC超高温陶瓷", middle: "C/SiC复合材料", inner: "SiO2气凝胶隔热瓦" },
    thicknessDistribution: { noseCone: 18, leadingEdge: 15, windward: 12, leeward: 6 },
    confidence: 0.87, reasoning: "基于3个相似Ma20工况成功案例，ZrB2-SiC外层可有效承受>4500kW/m²热流，C/SiC中间层提供结构支撑，气凝胶内层确保背壁温度<200°C",
    similarCases: ["case-ma20-001", "case-ma20-003", "case-ma20-007"],
    createdAt: now - 1800000,
  },
  {
    id: "rec2", vehicleId: "v2", taskId: "sim002", taskName: "X-51A Ma20攻角8度气动热仿真",
    materialCombo: { outer: "HfB2-SiC超高温陶瓷", middle: "PICA柔性防热层", inner: "SiO2气凝胶隔热瓦" },
    thicknessDistribution: { noseCone: 20, leadingEdge: 17, windward: 14, leeward: 8 },
    confidence: 0.79, reasoning: "Ma20+大攻角工况需要最高耐温材料，HfB2-SiC提供极端热流防护，PICA中间层可有效降低热传导",
    similarCases: ["case-ma20-002", "case-ma20-005"],
    createdAt: now - 3600000,
  },
  {
    id: "rec3", vehicleId: "v3", taskId: "sim003", taskName: "CAV-L Ma8攻角3度气动热仿真",
    materialCombo: { outer: "C/SiC复合材料", middle: "碳酚醛烧蚀材料", inner: "SiO2气凝胶隔热瓦" },
    thicknessDistribution: { noseCone: 10, leadingEdge: 8, windward: 6, leeward: 4 },
    confidence: 0.94, reasoning: "Ma8低热流工况，常规C/SiC外层即可满足，5个相似案例均验证该方案可靠性",
    similarCases: ["case-ma8-001", "case-ma8-004", "case-ma8-006", "case-ma8-008", "case-ma8-011"],
    createdAt: now - 7200000,
  },
];

export const mockDailyStats: DailyStats[] = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(now - (29 - i) * day);
  const dateStr = d.toISOString().slice(0, 10);
  const total = Math.floor(Math.random() * 5) + 3;
  const completed = Math.floor(total * (0.5 + Math.random() * 0.4));
  return {
    id: `ds_${i}`,
    date: dateStr,
    completionRate: Math.round((completed / total) * 100),
    avgHeatFluxMargin: Math.round(15 + Math.random() * 25),
    ablationPredictionAccuracy: Math.round(82 + Math.random() * 14),
    totalSimulations: total,
    completedSimulations: completed,
  };
});

export function generateMonitoringData(count: number = 60): Array<{
  timestamp: number;
  stagnationHeatFlux: number;
  wallTemperature: number;
  residual: number;
}> {
  const data: Array<{
    timestamp: number;
    stagnationHeatFlux: number;
    wallTemperature: number;
    residual: number;
  }> = [];
  let heatFlux = 800;
  let temp = 800;
  let residual = 1.0;
  for (let i = 0; i < count; i++) {
    heatFlux += (Math.random() - 0.45) * 120;
    heatFlux = Math.max(200, Math.min(5000, heatFlux));
    temp += (Math.random() - 0.45) * 80;
    temp = Math.max(400, Math.min(3000, temp));
    residual *= 0.92 + Math.random() * 0.06;
    residual = Math.max(1e-6, residual);
    data.push({
      timestamp: now - (count - i) * 60000,
      stagnationHeatFlux: Math.round(heatFlux * 10) / 10,
      wallTemperature: Math.round(temp * 10) / 10,
      residual: Math.round(residual * 1e8) / 1e8,
    });
  }
  return data;
}
