export type TaskStatus =
  | "pending"
  | "mesh_generating"
  | "flow_initializing"
  | "aero_thermal_computing"
  | "thermal_coupling"
  | "completed"
  | "error";

export type WarningLevel = "yellow" | "orange" | "red";

export type ApprovalLevel = "engineer" | "chief";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface SimulationTask {
  id: string;
  name: string;
  vehicleId: string;
  trajectoryId: string;
  status: TaskStatus;
  machNumber: number;
  angleOfAttack: number;
  reynoldsNumber: number;
  stagnationHeatFlux: number;
  wallTemperature: number;
  thermalProtectionThickness: number;
  consecutiveExceedances: number;
  isPaused: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface VehicleModel {
  id: string;
  name: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
}

export interface TrajectoryParams {
  id: string;
  name: string;
  fileName: string;
  machMin: number;
  machMax: number;
  altitudeMin: number;
  altitudeMax: number;
  angleOfAttack: number;
}

export interface StatusLog {
  id: string;
  taskId: string;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  timestamp: number;
  message: string;
}

export interface Warning {
  id: string;
  taskId: string;
  taskName: string;
  level: WarningLevel;
  heatFluxValue: number;
  thresholdValue: number;
  exceedRatio: number;
  designerReviewStatus: ApprovalStatus;
  designerReviewComment: string;
  designerReviewAt: number | null;
  createdAt: number;
}

export interface Approval {
  id: string;
  taskId: string;
  taskName: string;
  level: ApprovalLevel;
  approverName: string;
  status: ApprovalStatus;
  comment: string;
  timestamp: number;
}

export interface Report {
  id: string;
  taskId: string;
  taskName: string;
  pdfUrl: string;
  generatedAt: number;
  status: "generating" | "ready" | "failed";
}

export interface Material {
  id: string;
  name: string;
  category: string;
  maxTempThreshold: number;
  heatFluxThreshold: number;
  ablationRate: number;
  density: number;
  thermalConductivity: number;
  specificHeat: number;
}

export interface MaterialThreshold {
  id: string;
  materialId: string;
  heatFluxLimit: number;
  temperatureLimit: number;
  level: WarningLevel;
}

export interface Recommendation {
  id: string;
  vehicleId: string;
  taskId: string;
  taskName: string;
  materialCombo: { outer: string; middle: string; inner: string };
  thicknessDistribution: {
    noseCone: number;
    leadingEdge: number;
    windward: number;
    leeward: number;
  };
  confidence: number;
  reasoning: string;
  similarCases: string[];
  createdAt: number;
}

export interface DailyStats {
  id: string;
  date: string;
  completionRate: number;
  avgHeatFluxMargin: number;
  ablationPredictionAccuracy: number;
  totalSimulations: number;
  completedSimulations: number;
}

export interface User {
  id: string;
  name: string;
  role: string;
  avatar: string;
}

export interface MonitoringData {
  timestamp: number;
  stagnationHeatFlux: number;
  wallTemperature: number;
  residual: number;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "待提交",
  mesh_generating: "网格生成",
  flow_initializing: "流场初始化",
  aero_thermal_computing: "气动热计算",
  thermal_coupling: "热响应耦合",
  completed: "完成",
  error: "异常",
};

export const STATUS_COLORS: Record<TaskStatus, string> = {
  pending: "#6B7280",
  mesh_generating: "#3B82F6",
  flow_initializing: "#8B5CF6",
  aero_thermal_computing: "#FF6B35",
  thermal_coupling: "#F59E0B",
  completed: "#2ED573",
  error: "#FF4757",
};

export const WARNING_LABELS: Record<WarningLevel, string> = {
  yellow: "黄色预警",
  orange: "橙色预警",
  red: "红色预警",
};

export const WARNING_COLORS: Record<WarningLevel, string> = {
  yellow: "#FFD93D",
  orange: "#FF8C42",
  red: "#FF4757",
};

export const TASK_STATUS_FLOW: TaskStatus[] = [
  "pending",
  "mesh_generating",
  "flow_initializing",
  "aero_thermal_computing",
  "thermal_coupling",
  "completed",
];
