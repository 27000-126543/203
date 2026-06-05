import type { WarningLevel } from "../types";

const WARNING_THRESHOLDS: Record<WarningLevel, { min: number; max: number }> = {
  yellow: { min: 1.0, max: 1.2 },
  orange: { min: 1.2, max: 1.5 },
  red: { min: 1.5, max: Infinity },
};

export function evaluateWarning(
  heatFluxValue: number,
  thresholdValue: number
): WarningLevel | null {
  if (thresholdValue <= 0) return null;
  const ratio = heatFluxValue / thresholdValue;
  if (ratio < 1.0) return null;
  if (ratio >= WARNING_THRESHOLDS.red.min) return "red";
  if (ratio >= WARNING_THRESHOLDS.orange.min) return "orange";
  if (ratio >= WARNING_THRESHOLDS.yellow.min) return "yellow";
  return null;
}

export function getExceedRatio(heatFluxValue: number, thresholdValue: number): number {
  if (thresholdValue <= 0) return 0;
  return Math.round((heatFluxValue / thresholdValue) * 100) / 100;
}

export function shouldPauseVehicle(consecutiveExceedances: number): boolean {
  return consecutiveExceedances >= 3;
}

export function getWarningTargets(level: WarningLevel): string[] {
  switch (level) {
    case "yellow":
      return ["热防护设计师"];
    case "orange":
      return ["热防护设计师", "热防护总师"];
    case "red":
      return ["热防护设计师", "热防护总师", "首席科学家"];
  }
}
