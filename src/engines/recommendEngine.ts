import type { SimulationTask, Material, Recommendation } from "../types";
import { mockMaterials, mockRecommendations } from "../services/mockData";

export function findSimilarTasks(
  currentTask: SimulationTask,
  historicalTasks: SimulationTask[]
): SimulationTask[] {
  return historicalTasks.filter((t) => {
    if (t.id === currentTask.id) return false;
    if (t.status !== "completed") return false;
    const machDiff = Math.abs(t.machNumber - currentTask.machNumber);
    const aoaDiff = Math.abs(t.angleOfAttack - currentTask.angleOfAttack);
    const reynoldsSameOrder =
      Math.floor(Math.log10(t.reynoldsNumber)) ===
      Math.floor(Math.log10(currentTask.reynoldsNumber));
    return machDiff <= 0.5 && aoaDiff <= 2 && reynoldsSameOrder;
  });
}

export function calculateSimilarity(taskA: SimulationTask, taskB: SimulationTask): number {
  const machSim = 1 - Math.abs(taskA.machNumber - taskB.machNumber) / 25;
  const aoaSim = 1 - Math.abs(taskA.angleOfAttack - taskB.angleOfAttack) / 15;
  const reynoldsSim =
    1 -
    Math.abs(
      Math.log10(taskA.reynoldsNumber) - Math.log10(taskB.reynoldsNumber)
    ) / 3;
  return Math.round(((machSim * 0.4 + aoaSim * 0.3 + reynoldsSim * 0.3) * 100)) / 100;
}

export function recommendMaterials(
  task: SimulationTask,
  _historicalTasks: SimulationTask[]
): Recommendation[] {
  void task;
  void _historicalTasks;
  return mockRecommendations;
}

export function selectBestMaterial(heatFlux: number): Material {
  const suitable = mockMaterials.filter(
    (m) => m.heatFluxThreshold >= heatFlux
  );
  if (suitable.length === 0) return mockMaterials[mockMaterials.length - 1];
  return suitable.sort((a, b) => a.ablationRate - b.ablationRate)[0];
}

export function calculateConfidence(
  similarity: number,
  successRate: number,
  accuracy: number
): number {
  return Math.round(similarity * 0.4 * successRate * 0.3 * accuracy * 0.3 * 100) / 100;
}
