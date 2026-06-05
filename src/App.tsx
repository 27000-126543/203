import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/Layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import Simulation from "@/pages/Simulation";
import SimulationCreate from "@/pages/SimulationCreate";
import Monitor from "@/pages/Monitor";
import Warning from "@/pages/Warning";
import Recommendation from "@/pages/Recommendation";
import Report from "@/pages/Report";
import Performance from "@/pages/Performance";
import { useSimulationStore } from "@/stores/simulationStore";
import { useWarningStore } from "@/stores/warningStore";
import { useStatsStore } from "@/stores/statsStore";

function DataInitializer() {
  const fetchTasks = useSimulationStore((s) => s.fetchTasks);
  const fetchWarnings = useWarningStore((s) => s.fetchWarnings);
  const fetchStats = useStatsStore((s) => s.fetchStats);

  useEffect(() => {
    fetchTasks();
    fetchWarnings();
    fetchStats();
  }, [fetchTasks, fetchWarnings, fetchStats]);

  return null;
}

export default function App() {
  return (
    <Router>
      <DataInitializer />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/simulation" element={<Simulation />} />
          <Route path="/simulation/create" element={<SimulationCreate />} />
          <Route path="/monitor/:id" element={<Monitor />} />
          <Route path="/warning" element={<Warning />} />
          <Route path="/recommendation" element={<Recommendation />} />
          <Route path="/report" element={<Report />} />
          <Route path="/dashboard" element={<Performance />} />
        </Route>
      </Routes>
    </Router>
  );
}
