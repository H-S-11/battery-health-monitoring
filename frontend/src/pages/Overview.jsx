import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Activity, AlertTriangle, BatteryWarning, FileSpreadsheet, CheckCircle } from 'lucide-react';
import { api } from '../services/api';

export default function Overview() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState({
    analyzed: 0,
    healthy: 0,
    watch: 0,
    nearEol: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const data = await api.getDashboardMetrics();
        setMetrics(data);
      } catch (error) {
        console.error("Failed to fetch dashboard metrics", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchMetrics();
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Battery Health Monitoring</h1>
          <p className="text-slate-600 mb-6 text-lg">
            Predict remaining useful life and identify batteries requiring maintenance before failure.
          </p>
          <button 
            onClick={() => navigate('/analyze')}
            className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-slate-900 hover:bg-slate-800 transition-colors"
          >
            Analyze Battery Data
            <ArrowRight className="ml-2 -mr-1 h-5 w-5" />
          </button>
        </div>
      </section>

      {/* Metrics Section */}
      <section>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">System Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
            <div className="flex items-start">
              <div className="p-3 rounded-lg bg-blue-50 text-blue-600 mr-4">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Batteries Analyzed</p>
                <p className="text-2xl font-bold text-slate-900">
                  {loading ? '-' : (metrics.analyzed > 0 ? metrics.analyzed : '0')}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
            <div className="flex items-start">
              <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600 mr-4">
                <CheckCircle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Healthy Batteries</p>
                <p className="text-2xl font-bold text-slate-900">
                  {loading ? '-' : (metrics.analyzed > 0 ? metrics.healthy : '0')}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
            <div className="flex items-start">
              <div className="p-3 rounded-lg bg-amber-50 text-amber-600 mr-4">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Watch Status</p>
                <p className="text-2xl font-bold text-slate-900">
                  {loading ? '-' : (metrics.analyzed > 0 ? metrics.watch : '0')}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
            <div className="flex items-start">
              <div className="p-3 rounded-lg bg-red-50 text-red-600 mr-4">
                <BatteryWarning className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Require Replacement</p>
                <p className="text-2xl font-bold text-slate-900">
                  {loading ? '-' : (metrics.analyzed > 0 ? metrics.nearEol : '0')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-slate-50 rounded-xl p-8 border border-slate-200 mt-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          <div className="absolute top-6 left-[15%] right-[15%] h-[2px] bg-slate-200 hidden md:block"></div>
          
          <div className="relative flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-white border-2 border-slate-300 flex items-center justify-center text-slate-700 font-bold mb-4 z-10">
              1
            </div>
            <h3 className="font-medium text-slate-900">Upload cycle data</h3>
            <p className="text-sm text-slate-500 mt-1">Provide CSV files containing battery voltage, current, and temp profiles.</p>
          </div>

          <div className="relative flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-white border-2 border-slate-300 flex items-center justify-center text-slate-700 font-bold mb-4 z-10">
              2
            </div>
            <h3 className="font-medium text-slate-900">Run health analysis</h3>
            <p className="text-sm text-slate-500 mt-1">Our models calculate remaining useful life based on degradation patterns.</p>
          </div>

          <div className="relative flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-white border-2 border-slate-300 flex items-center justify-center text-slate-700 font-bold mb-4 z-10">
              3
            </div>
            <h3 className="font-medium text-slate-900">Review recommendations</h3>
            <p className="text-sm text-slate-500 mt-1">Identify at-risk batteries and schedule preemptive maintenance.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
