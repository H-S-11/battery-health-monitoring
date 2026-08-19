import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'

import AppShell from './layout/AppShell'
import Overview from './pages/Overview'
import AnalyzeData from './pages/AnalyzeData'
import BatteryReport from './pages/BatteryReport'
import BatteryDetails from './pages/BatteryDetails'
import ModelPerformance from './pages/ModelPerformance'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppShell />}>
          <Route index element={<Overview />} />
          <Route path="analyze" element={<AnalyzeData />} />
          <Route path="report" element={<BatteryReport />} />
          <Route path="report/:id" element={<BatteryReport />} />
          <Route path="battery/:batteryId" element={<BatteryDetails />} />
          <Route path="performance" element={<ModelPerformance />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
