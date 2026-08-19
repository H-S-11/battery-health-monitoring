import React from 'react';

export default function BatteryStatusBadge({ status }) {
  const getStatusStyles = () => {
    switch (status) {
      case 'Healthy':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Watch':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Near-EOL':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getStatusDot = () => {
    switch (status) {
      case 'Healthy':
        return 'bg-emerald-500';
      case 'Watch':
        return 'bg-amber-500';
      case 'Near-EOL':
        return 'bg-red-500';
      default:
        return 'bg-slate-500';
    }
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusStyles()}`}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${getStatusDot()}`}></span>
      {status}
    </span>
  );
}
