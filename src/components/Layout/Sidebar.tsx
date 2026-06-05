import { NavLink } from "react-router-dom";
import {
  Flame,
  LayoutDashboard,
  Cpu,
  Activity,
  ShieldAlert,
  Lightbulb,
  FileText,
  BarChart3,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "工作台" },
  { to: "/simulation", icon: Cpu, label: "模拟中心" },
  { to: "/monitor", icon: Activity, label: "实时监控" },
  { to: "/warning", icon: ShieldAlert, label: "预警与审批" },
  { to: "/recommendation", icon: Lightbulb, label: "智能推荐" },
  { to: "/report", icon: FileText, label: "报告与导出" },
  { to: "/dashboard", icon: BarChart3, label: "性能看板" },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-white/5 bg-space-card/80 backdrop-blur-xl transition-all duration-300",
        collapsed ? "w-16" : "w-56"
      )}
    >
      <div className="flex h-16 items-center gap-3 border-b border-white/5 px-4">
        <Flame className="h-8 w-8 shrink-0 text-accent-orange" />
        {!collapsed && (
          <h1 className="whitespace-nowrap font-rajdhani text-lg font-bold text-white">
            Hypersonic TPS
          </h1>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "mx-2 flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "border-accent-orange bg-accent-orange/10 text-accent-orange"
                  : "border-transparent text-gray-400 hover:bg-white/5 hover:text-white"
              )
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={onToggle}
        className="mx-2 mb-2 flex items-center justify-center rounded-lg p-2 text-gray-500 transition-colors hover:bg-white/5 hover:text-white"
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>

      <div className="border-t border-white/5 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-orange/20">
            <span className="text-xs font-bold text-accent-orange">李</span>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">李明</p>
              <p className="truncate text-xs text-gray-500">气动热工程师</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
