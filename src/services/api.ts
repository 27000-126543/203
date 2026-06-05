const API_BASE = "http://localhost:5001/api";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  simulations: {
    list: () => request<any[]>("/simulations"),
    get: (id: string) => request<any>(`/simulations/${id}`),
    create: (data: any) => request<any>("/simulations", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/simulations/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    advance: (id: string) => request<any>(`/simulations/${id}/advance`, { method: "POST" }),
    monitor: (id: string) => request<any>(`/simulations/${id}/monitor`),
    statusLogs: (id: string) => request<any[]>(`/simulations/${id}/status-logs`),
    updateThickness: (id: string, thickness: number) =>
      request<any>(`/simulations/${id}/thickness`, { method: "PUT", body: JSON.stringify({ thickness }) }),
  },

  vehicles: {
    list: () => request<any[]>("/data/vehicles"),
    upload: async (file: File, name: string, noseRadius?: number, bodyLength?: number) => {
      const form = new FormData();
      form.append("file", file);
      form.append("name", name);
      if (noseRadius != null) form.append("noseRadius", String(noseRadius));
      if (bodyLength != null) form.append("bodyLength", String(bodyLength));
      const res = await fetch(`${API_BASE}/upload/vehicle`, { method: "POST", body: form });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
  },

  trajectories: {
    list: () => request<any[]>("/data/trajectories"),
    upload: async (file: File, name: string, machMin?: number, machMax?: number, altMin?: number, altMax?: number, aoa?: number) => {
      const form = new FormData();
      form.append("file", file);
      form.append("name", name);
      if (machMin != null) form.append("machMin", String(machMin));
      if (machMax != null) form.append("machMax", String(machMax));
      if (altMin != null) form.append("altitudeMin", String(altMin));
      if (altMax != null) form.append("altitudeMax", String(altMax));
      if (aoa != null) form.append("angleOfAttack", String(aoa));
      const res = await fetch(`${API_BASE}/upload/trajectory`, { method: "POST", body: form });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
  },

  materials: {
    list: () => request<any[]>("/data/materials"),
  },

  warnings: {
    list: (level?: string) => request<any[]>(`/data/warnings${level && level !== "all" ? `?level=${level}` : ""}`),
    review: (id: string, status: string, comment: string, newThickness?: number) =>
      request<any>(`/data/warnings/${id}/review`, {
        method: "POST",
        body: JSON.stringify({ status, comment, newThickness }),
      }),
  },

  approvals: {
    list: (taskId?: string) => request<any[]>(`/data/approvals${taskId ? `?taskId=${taskId}` : ""}`),
    decide: (id: string, status: string, comment: string) =>
      request<any>(`/data/approvals/${id}/decide`, {
        method: "POST",
        body: JSON.stringify({ status, comment }),
      }),
  },

  reports: {
    list: () => request<any[]>("/reports"),
    generate: (taskId: string) => request<any>("/reports", { method: "POST", body: JSON.stringify({ taskId }) }),
    downloadUrl: (reportId: string) => `${API_BASE}/reports/${reportId}/download`,
  },

  stats: {
    daily: (days: number = 30) => request<any[]>(`/stats/daily?days=${days}`),
  },
};
