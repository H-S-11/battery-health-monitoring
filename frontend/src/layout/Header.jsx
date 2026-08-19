import React from 'react';
import { useLocation } from 'react-router-dom';

const routeTitles = {
  '/': 'Overview',
  '/analyze': 'Analyze Battery Dataset',
  '/report': 'Battery Health Report',
  '/performance': 'Model Performance',
};

export default function Header() {
  const location = useLocation();
  
  // Try exact match or base route
  const getTitle = () => {
    if (routeTitles[location.pathname]) return routeTitles[location.pathname];
    if (location.pathname.startsWith('/report/')) return 'Battery Details';
    return 'BatteryLife AI';
  };

  return (
    <header className="bg-white border-b border-slate-200 h-16 flex items-center px-8 shrink-0">
      <h2 className="text-lg font-semibold text-slate-800">
        {getTitle()}
      </h2>
      <div className="ml-auto flex items-center space-x-4">
        {/* Placeholder for potential future user profile or global actions */}
        <div className="text-sm text-slate-500 font-medium">Operations Dashboard</div>
      </div>
    </header>
  );
}
