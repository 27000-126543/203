import { motion } from "framer-motion";
import {
  Sparkles,
  ArrowRight,
  Layers,
  Thermometer,
  Shield,
  Wind,
  CheckCircle,
  XCircle,
  History,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { mockRecommendations, mockMaterials } from "@/services/mockData";
import { useSimulationStore } from "@/stores/simulationStore";
import type { Recommendation } from "@/types";
import { formatHeatFlux, formatThickness } from "@/utils/format";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const LOCATION_KEYS = ["noseCone", "leadingEdge", "windward", "leeward"] as const;
const LOCATION_LABELS: Record<string, string> = {
  noseCone: "驻点",
  leadingEdge: "前缘",
  windward: "迎风面",
  leeward: "背风面",
};
const LOCATION_ICONS: Record<string, React.ElementType> = {
  noseCone: Thermometer,
  leadingEdge: Shield,
  windward: Wind,
  leeward: Layers,
};

const AVG_THICKNESS: Record<string, number> = {
  noseCone: 14,
  leadingEdge: 11,
  windward: 8,
  leeward: 5,
};

const historicalCases = [
  { id: "case-ma20-001", mach: 20, aoa: 5, combo: "ZrB2-SiC / C/SiC / SiO2气凝胶", passed: true },
  { id: "case-ma20-003", mach: 19.5, aoa: 6, combo: "ZrB2-SiC / C/SiC / SiO2气凝胶", passed: true },
  { id: "case-ma20-005", mach: 21, aoa: 8, combo: "HfB2-SiC / PICA / SiO2气凝胶", passed: true },
  { id: "case-ma8-001", mach: 8, aoa: 3, combo: "C/SiC / 碳酚醛 / SiO2气凝胶", passed: true },
  { id: "case-ma15-002", mach: 15, aoa: 7, combo: "C/SiC / 碳酚醛 / SiO2气凝胶", passed: false },
];

function getConfidenceColor(confidence: number): string {
  if (confidence > 0.8) return "#2ED573";
  if (confidence >= 0.6) return "#FFD93D";
  return "#FF4757";
}

function getConfidenceLabel(confidence: number): string {
  if (confidence > 0.8) return "高置信";
  if (confidence >= 0.6) return "中置信";
  return "低置信";
}

function findMaterial(name: string) {
  return mockMaterials.find((m) => m.name === name);
}

const LAYER_CONFIG = [
  { key: "outer" as const, label: "外层", propKey: "maxTempThreshold" as const, unit: "K" },
  { key: "middle" as const, label: "中间层", propKey: "heatFluxThreshold" as const, unit: "kW/m²" },
  { key: "inner" as const, label: "内层", propKey: "ablationRate" as const, unit: "mm/s" },
];

function MaterialCard({
  name,
  label,
  propKey,
  unit,
}: {
  name: string;
  label: string;
  propKey: "maxTempThreshold" | "heatFluxThreshold" | "ablationRate";
  unit: string;
}) {
  const mat = findMaterial(name);
  const value = mat ? mat[propKey] : 0;
  return (
    <div className="flex-1 rounded-lg bg-[#0A0E1A] border border-gray-800 p-3 min-w-0">
      <p className="text-gray-500 text-xs mb-1">{label}</p>
      <p className="text-white text-sm font-medium truncate">{name}</p>
      {mat && (
        <>
          <p className="text-gray-400 text-xs mt-0.5">{mat.category}</p>
          <p className="text-accent-orange font-mono text-sm mt-1.5">
            {value}
            <span className="text-gray-500 text-xs ml-1">{unit}</span>
          </p>
        </>
      )}
    </div>
  );
}

function ThicknessItem({
  locationKey,
  value,
}: {
  locationKey: string;
  value: number;
}) {
  const Icon = LOCATION_ICONS[locationKey];
  const avg = AVG_THICKNESS[locationKey];
  const barData = [
    { name: "当前", value, fill: "#FF6B35" },
    { name: "均值", value: avg, fill: "#374151" },
  ];
  return (
    <div className="flex-1 rounded-lg bg-[#0A0E1A] border border-gray-800 p-3 min-w-0">
      <div className="flex items-center gap-1.5 mb-2">
        <Icon size={14} className="text-gray-400" />
        <span className="text-gray-400 text-xs">{LOCATION_LABELS[locationKey]}</span>
      </div>
      <p className="text-white font-mono text-base font-bold">
        {formatThickness(value)}
      </p>
      <div className="h-10 mt-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={barData} barSize={12}>
            <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#6B7280" }} axisLine={false} tickLine={false} />
            <YAxis hide domain={[0, (d: number) => d * 1.3]} />
            <Bar dataKey="value" radius={[3, 3, 0, 0]}>
              {barData.map((entry, idx) => (
                <Cell key={idx} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function RecommendationCard({ rec, index }: { rec: Recommendation; index: number }) {
  const confidenceColor = getConfidenceColor(rec.confidence);
  const confidencePct = Math.round(rec.confidence * 100);

  return (
    <motion.div
      variants={cardVariants}
      className="rounded-xl bg-[#111827] border border-gray-800 border-l-4 border-l-accent-orange overflow-hidden"
    >
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-accent-orange/15 text-accent-orange text-xs font-semibold flex-shrink-0">
              <Sparkles size={13} />
              推荐
            </span>
            <h3 className="text-white font-medium truncate">{rec.taskName}</h3>
          </div>
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-3"
            style={{
              backgroundColor: `${confidenceColor}18`,
              color: confidenceColor,
            }}
          >
            {confidencePct}% {getConfidenceLabel(rec.confidence)}
          </span>
        </div>

        <div className="flex items-center gap-2 mb-4">
          {LAYER_CONFIG.map((layer, i) => (
            <div key={layer.key} className="flex items-center gap-2 flex-1 min-w-0">
              <MaterialCard
                name={rec.materialCombo[layer.key]}
                label={layer.label}
                propKey={layer.propKey}
                unit={layer.unit}
              />
              {i < LAYER_CONFIG.length - 1 && (
                <ArrowRight size={16} className="text-gray-600 flex-shrink-0" />
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2 mb-4">
          {LOCATION_KEYS.map((key) => (
            <ThicknessItem
              key={key}
              locationKey={key}
              value={rec.thicknessDistribution[key]}
            />
          ))}
        </div>

        <div className="rounded-lg bg-[#0A0E1A] border border-gray-800 p-3 mb-4">
          <p className="text-gray-400 text-xs mb-1">推荐理由</p>
          <p className="text-gray-300 text-sm leading-relaxed">{rec.reasoning}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-gray-500 text-xs">相似案例</span>
          <span
            className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-semibold"
            style={{
              backgroundColor: `${confidenceColor}20`,
              color: confidenceColor,
            }}
          >
            {rec.similarCases.length}
          </span>
          {rec.similarCases.map((caseId) => (
            <span
              key={caseId}
              className="px-2 py-0.5 rounded-full bg-gray-800 text-gray-400 text-xs font-mono"
            >
              {caseId}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export default function RecommendationPage() {
  useSimulationStore((s) => s.tasks);

  return (
    <motion.div
      className="min-h-screen bg-[#0A0E1A] p-6 space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={cardVariants}>
        <h1 className="text-white text-2xl font-bold">智能推荐引擎</h1>
        <p className="text-gray-400 text-sm mt-1">
          基于历史案例与仿真数据，为热防护方案提供智能材料组合与厚度分布推荐
        </p>
      </motion.div>

      <div className="space-y-5">
        {mockRecommendations.map((rec, i) => (
          <RecommendationCard key={rec.id} rec={rec} index={i} />
        ))}
      </div>

      <motion.div
        variants={cardVariants}
        className="rounded-xl bg-[#111827] border border-gray-800 overflow-hidden"
      >
        <div className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <History size={18} className="text-accent-orange" />
            <h2 className="text-white text-lg font-semibold">历史案例匹配</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-gray-400 font-medium py-3 px-3">案例编号</th>
                  <th className="text-left text-gray-400 font-medium py-3 px-3">马赫数</th>
                  <th className="text-left text-gray-400 font-medium py-3 px-3">攻角 (°)</th>
                  <th className="text-left text-gray-400 font-medium py-3 px-3">材料组合</th>
                  <th className="text-left text-gray-400 font-medium py-3 px-3">结果</th>
                </tr>
              </thead>
              <tbody>
                {historicalCases.map((c) => (
                  <tr key={c.id} className="border-b border-gray-800/50 hover:bg-[#0A0E1A]/60 transition-colors">
                    <td className="py-3 px-3 font-mono text-info-blue text-xs">{c.id}</td>
                    <td className="py-3 px-3 text-gray-200 font-mono">Ma {c.mach}</td>
                    <td className="py-3 px-3 text-gray-200 font-mono">{c.aoa}°</td>
                    <td className="py-3 px-3 text-gray-300 text-xs">{c.combo}</td>
                    <td className="py-3 px-3">
                      {c.passed ? (
                        <span className="inline-flex items-center gap-1 text-success-green text-xs font-medium">
                          <CheckCircle size={14} />
                          通过
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-warning-red text-xs font-medium">
                          <XCircle size={14} />
                          未通过
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
