export function formatHeatFlux(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(2)} MW/m²`;
  return `${value.toFixed(1)} kW/m²`;
}

export function formatTemperature(value: number): string {
  return `${value.toFixed(0)} K`;
}

export function formatThickness(value: number): string {
  return `${value.toFixed(1)} mm`;
}

export function formatReynolds(value: number): string {
  if (value === 0) return "0";
  const exp = Math.floor(Math.log10(value));
  const mantissa = value / Math.pow(10, exp);
  return `${mantissa.toFixed(1)}×10^${exp}`;
}

export function formatDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function formatDuration(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatFileSize(bytes: number): string {
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(1)} GB`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}
