import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BatteryStatusBadge from '../components/report/BatteryStatusBadge';
import CapacityTrendChart from '../components/charts/CapacityTrendChart';
import LifecycleChart from '../components/charts/LifecycleChart';
import { ArrowLeft, Activity, Thermometer, Zap, Clock } from 'lucide-react';

export default function BatteryDetails() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const battery = state?.battery;

  if (!battery) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600 mb-4">Battery details not found.</p>
        <button onClick={() => navigate('/report')} className="text-blue-600 hover:underline">
          Return to Report
        </button>
      </div>
    );
  }

  const latestHistory = battery.history[battery.history.length - 1];
  const currentCycle = latestHistory ? latestHistory.Cycle : 0;

  return (
    <div className="max-w-4xl mx-auto py-6">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to Report
      </button>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            Battery {battery.battery_id}
            <BatteryStatusBadge status={battery.health_status} />
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Current SOH: {(battery.current_soh * 100).toFixed(1)}% | Predicted RUL: {battery.predicted_rul} cycles
          </p>
        </div>
        
        <div className={`mt-4 sm:mt-0 px-4 py-3 rounded-lg border flex flex-col items-end ${
          battery.health_status === 'Near-EOL' ? 'bg-red-50 border-red-200' :
          battery.health_status === 'Watch' ? 'bg-amber-50 border-amber-200' :
          'bg-emerald-50 border-emerald-200'
        }`}>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Recommended Action</span>
          <span className="text-sm font-medium text-slate-900">{battery.recommended_action}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Capacity Degradation Trend</h2>
          <CapacityTrendChart data={battery.history} />
        </div>
        
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-center">
          <h2 className="text-base font-semibold text-slate-900 mb-6">Lifecycle Position</h2>
          <LifecycleChart currentCycle={currentCycle} predictedRul={battery.predicted_rul} />
        </div>
      </div>

      <h2 className="text-lg font-semibold text-slate-900 mb-4">Key Degradation Indicators</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center text-slate-500 mb-3">
            <Activity className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">Capacity Fade Slope</span>
          </div>
          <p className="text-xl font-bold text-slate-900">{battery.metrics.capacity_fade_slope}</p>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Rate of capacity decrease over the last 5 cycles (Ah/cycle).
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center text-slate-500 mb-3">
            <Zap className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">Voltage Drop Rate</span>
          </div>
          <p className="text-xl font-bold text-slate-900">{battery.metrics.voltage_drop_rate}</p>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Rate of mean voltage drop indicating loss of plateau stability.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center text-slate-500 mb-3">
            <Thermometer className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">Temp Spread (Max-Mean)</span>
          </div>
          <p className="text-xl font-bold text-slate-900">{battery.metrics.temp_spread} °C</p>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Thermal instability proxy. Rises as internal resistance increases.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center text-slate-500 mb-3">
            <Clock className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">Internal Resistance Proxy</span>
          </div>
          <p className="text-xl font-bold text-slate-900">{battery.metrics.ir_proxy}</p>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Voltage variance normalized by current. Indicates cell aging.
          </p>
        </div>
      </div>
    </div>
  );
}
