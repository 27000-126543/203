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

export default function App() {
  return (
    <Router>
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
