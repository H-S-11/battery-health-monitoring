import React from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, BarChart2, FileText, Database } from 'lucide-react';

const navItems = [
  { name: 'Overview', path: '/', icon: Activity },
  { name: 'Analyze Data', path: '/analyze', icon: Database },
  { name: 'Battery Report', path: '/report', icon: FileText },
  { name: 'Model Performance', path: '/performance', icon: BarChart2 },
];

export default function Sidebar() {
  return (
    <div className="w-64 bg-slate-900 text-slate-100 flex flex-col h-full shrink-0">
      <div className="p-6">
        <h1 className="text-xl font-bold tracking-tight">BatteryLife AI</h1>
        <p className="text-xs text-slate-400 mt-1">Health & RUL Monitoring</p>
      </div>
      <nav className="flex-1 px-4 space-y-1 mt-4">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center px-4 py-3 text-sm font-medium rounded-md transition-colors ${
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5 mr-3 opacity-75" />
            {item.name}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center px-4 py-2 text-xs text-slate-400">
          <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></div>
          System Online
        </div>
      </div>
    </div>
  );
}
