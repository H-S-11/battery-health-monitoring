import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import BatteryTable from '../components/report/BatteryTable';
import { api } from '../services/api';
import { Loader2, Download, AlertTriangle, BatteryWarning, CheckCircle } from 'lucide-react';

export default function BatteryReport() {
  const { id } = useParams(); // If we navigate here with an ID
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Usually we fetch the latest or the specific report
    // For this prototype, we'll fetch the specific one if we have an ID
    // Otherwise we'd show a list of past reports.
    
    // As a hack to allow the user to view a report without an ID in the URL, 
    // we'll try to find any json file in data/ or prompt them to analyze.
    
    const fetchReport = async () => {
      try {
        if (!id) {
          // If they just click "Battery Report" in sidebar without analyzing
          setError("No analysis selected. Please run an analysis first.");
          setLoading(false);
          return;
        }

        const data = await api.getReport(id);
        setReport(data);
      } catch (err) {
        setError(err.message || "Failed to load report");
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [id]);

  const handleDownload = () => {
    if (!report) return;
    
    // Create CSV content
    const headers = ['Battery ID', 'Current SOH', 'Predicted RUL', 'Health Status', 'Recommended Action'];
    const rows = report.batteries.map(b => [
      b.battery_id,
      b.current_soh,
      b.predicted_rul,
      b.health_status,
      b.recommended_action
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(',') + '\n' 
      + rows.map(e => e.join(",")).join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `battery_report_${report.analysis_id}.csv`);
    document.body.appendChild(link); // Required for FF
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <p className="text-slate-600 mb-4">{error}</p>
          <button 
            onClick={() => navigate('/analyze')}
            className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm font-medium hover:bg-slate-800"
          >
            Go to Analyze Data
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Battery Health Report</h1>
          <p className="text-slate-500 mt-1 text-sm">Analysis ID: {report.analysis_id}</p>
        </div>
        <button 
          onClick={handleDownload}
          className="inline-flex items-center px-4 py-2 border border-slate-300 text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 shadow-sm"
        >
          <Download className="w-4 h-4 mr-2" />
          Download CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col">
          <span className="text-sm font-medium text-slate-500 mb-1">Analyzed</span>
          <span className="text-2xl font-bold text-slate-900">{report.summary.total_batteries}</span>
        </div>
        
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex flex-col">
          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-red-800 mb-1">Require Replacement</span>
            <BatteryWarning className="w-5 h-5 text-red-600" />
          </div>
          <span className="text-2xl font-bold text-red-900">{report.summary.near_eol}</span>
        </div>

        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex flex-col">
          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-amber-800 mb-1">Watch / Maint.</span>
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <span className="text-2xl font-bold text-amber-900">{report.summary.watch}</span>
        </div>

        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex flex-col">
          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-emerald-800 mb-1">Healthy</span>
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <span className="text-2xl font-bold text-emerald-900">{report.summary.healthy}</span>
        </div>
      </div>

      {/* Table */}
      <BatteryTable batteries={report.batteries.map(b => ({...b, analysis_id: report.analysis_id}))} />

      {/* Insights & Recommendations */}
      <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center">
          <AlertTriangle className="w-6 h-6 mr-2 text-slate-700" />
          Battery-Replacement Strategy Recommendations
        </h2>
        <div className="space-y-4">
          {report.summary.near_eol > 0 && (
            <div className="flex items-start bg-red-50 p-4 rounded-lg border border-red-100">
              <BatteryWarning className="w-6 h-6 text-red-600 mr-3 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-red-900">Immediate Action Required</h3>
                <p className="text-red-800 text-sm mt-1">Replace the {report.summary.near_eol} batteries in the Near-EOL stage immediately to prevent operational failure.</p>
              </div>
            </div>
          )}
          {report.summary.watch > 0 && (
            <div className="flex items-start bg-amber-50 p-4 rounded-lg border border-amber-100">
              <AlertTriangle className="w-6 h-6 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-amber-900">Short-term Planning</h3>
                <p className="text-amber-800 text-sm mt-1">Schedule maintenance for the {report.summary.watch} batteries currently on watch. Prepare inventory for replacement within the next 20-30 cycles.</p>
              </div>
            </div>
          )}
          <div className="flex items-start bg-emerald-50 p-4 rounded-lg border border-emerald-100">
            <CheckCircle className="w-6 h-6 text-emerald-600 mr-3 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-emerald-900">Long-term Strategy</h3>
              <p className="text-emerald-800 text-sm mt-1">Implement a continuous monitoring approach to track degradation of healthy units, using early warning metrics (like capacity fade slope) to proactively order replacements before they enter the watch phase.</p>
            </div>
          </div>
        </div>
      </div>
      
    </div>
  );
}
