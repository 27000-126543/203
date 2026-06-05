import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Bell, Settings } from "lucide-react";
import Sidebar from "./Sidebar";
import { useWarningStore } from "../../stores/warningStore";
import { cn } from "@/lib/utils";

const routeLabels: Record<string, string> = {
  "/": "工作台",
  "/simulation": "模拟中心",
  "/simulation/create": "创建模拟",
  "/monitor": "实时监控",
  "/warning": "预警与审批",
  "/recommendation": "智能推荐",
  "/report": "报告与导出",
  "/dashboard": "性能看板",
};

function Breadcrumbs() {
  const location = useLocation();
  const segments = location.pathname.split("/").filter(Boolean);

  const crumbs =
    segments.length === 0
      ? [{ path: "/", label: "工作台" }]
      : [
          { path: "/", label: "首页" },
          ...segments.map((_, i) => {
            const path = "/" + segments.slice(0, i + 1).join("/");
            return { path, label: routeLabels[path] || segments[i] };
          }),
        ];

  return (
    <div className="flex items-center gap-2 text-sm">
      {crumbs.map((crumb, i) => (
        <span key={crumb.path} className="flex items-center gap-2">
          {i > 0 && <span className="text-gray-600">/</span>}
          <span
            className={cn(
              i === crumbs.length - 1 ? "text-white" : "text-gray-500"
            )}
          >
            {crumb.label}
          </span>
        </span>
      ))}
    </div>
  );
}

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const pendingCount = useWarningStore((s) => s.getPendingWarnings().length);

  return (
    <div className="min-h-screen bg-space-bg text-white">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />

      <div
        className={cn(
          "flex min-h-screen flex-col transition-all duration-300",
          collapsed ? "ml-16" : "ml-56"
        )}
      >
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/5 bg-space-card/60 px-6 backdrop-blur-xl">
          <Breadcrumbs />
          <div className="flex items-center gap-4">
            <button className="relative rounded-lg p-2 text-gray-400 transition-colors hover:bg-white/5 hover:text-white">
              <Bell className="h-5 w-5" />
              {pendingCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-warning-red text-[10px] font-bold text-white">
                  {pendingCount > 9 ? "9+" : pendingCount}
                </span>
              )}
            </button>
            <button className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-white/5 hover:text-white">
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
