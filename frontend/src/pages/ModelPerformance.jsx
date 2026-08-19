import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Loader2, TrendingDown, Target, CheckCircle } from 'lucide-react';

export default function ModelPerformance() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const data = await api.getModelMetrics();
        setMetrics(data);
      } catch (err) {
        setError(err.message || 'Failed to fetch model metrics');
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <p className="text-slate-600 mb-4">{error || "Model metrics not available."}</p>
          <p className="text-sm text-slate-500">Ensure the backend is running and the models have been trained.</p>
        </div>
      </div>
    );
  }

  const { regression, classification } = metrics;

  return (
    <div className="max-w-5xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Model Performance Metrics</h1>
        <p className="text-slate-600 mt-2">
          Evaluation results for the deployed models predicting Remaining Useful Life and Health Status.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Regression Models */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center">
              <TrendingDown className="w-5 h-5 mr-2 text-slate-500" />
              RUL Prediction
            </h2>
            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-800 flex items-center">
              <CheckCircle className="w-3 h-3 mr-1" /> Best Model Deployed
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50">
              <h3 className="font-medium text-slate-900">{regression.model}</h3>
              <p className="text-sm text-slate-500 mt-1">Directly predicts the exact number of remaining cycles before EOL (70% rated capacity).</p>
            </div>
            <div className="p-5 grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">RMSE</p>
                <p className="text-2xl font-bold text-slate-900">{regression.metrics.rmse.toFixed(3)}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">MAE</p>
                <p className="text-2xl font-bold text-slate-900">{regression.metrics.mae.toFixed(3)}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">R² Score</p>
                <p className="text-2xl font-bold text-slate-900">{regression.metrics.r2.toFixed(4)}</p>
              </div>
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <h4 className="text-sm font-semibold text-slate-900 mb-2">Other Models Evaluated (Offline)</h4>
            <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
              <li>Support Vector Regression (SVR)</li>
              <li>Gradient Boosting Regressor</li>
            </ul>
          </div>
        </section>

        {/* Classification Models */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center">
              <Target className="w-5 h-5 mr-2 text-slate-500" />
              Health Status Classification
            </h2>
            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-800 flex items-center">
              <CheckCircle className="w-3 h-3 mr-1" /> Best Model Deployed
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50">
              <h3 className="font-medium text-slate-900">{classification.model}</h3>
              <p className="text-sm text-slate-500 mt-1">Classifies batteries into 'Healthy' vs 'Near-EOL' (RUL ≤ 20 cycles).</p>
            </div>
            <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Accuracy</p>
                <p className="text-2xl font-bold text-slate-900">{(classification.metrics.accuracy * 100).toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Precision</p>
                <p className="text-2xl font-bold text-slate-900">{(classification.metrics.precision * 100).toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Recall</p>
                <p className="text-2xl font-bold text-slate-900">{(classification.metrics.recall * 100).toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">F1 Score</p>
                <p className="text-2xl font-bold text-slate-900">{(classification.metrics.f1 * 100).toFixed(1)}%</p>
              </div>
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <h4 className="text-sm font-semibold text-slate-900 mb-2">Other Models Evaluated (Offline)</h4>
            <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
              <li>Support Vector Classifier (SVC)</li>
              <li>Gradient Boosting Classifier</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
