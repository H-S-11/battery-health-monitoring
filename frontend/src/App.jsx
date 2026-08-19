import { Routes, Route, Navigate } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import Overview from './pages/Overview'
import AnalyzeData from './pages/AnalyzeData'
import BatteryReport from './pages/BatteryReport'
import BatteryDetails from './pages/BatteryDetails'
import ModelPerformance from './pages/ModelPerformance'

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/analyze" element={<AnalyzeData />} />
        <Route path="/report" element={<BatteryReport />} />
        <Route path="/report/:id" element={<BatteryReport />} />
        <Route path="/battery/:batteryId" element={<BatteryDetails />} />
        <Route path="/models" element={<ModelPerformance />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}
