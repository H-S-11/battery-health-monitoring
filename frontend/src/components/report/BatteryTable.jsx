import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import BatteryStatusBadge from './BatteryStatusBadge';
import { Search, ChevronDown, ChevronUp } from 'lucide-react';

export default function BatteryTable({ batteries }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState({ key: 'risk', direction: 'desc' });

  // Map status to risk levels for sorting
  const riskLevels = { 'Near-EOL': 3, 'Watch': 2, 'Healthy': 1 };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredAndSortedBatteries = useMemo(() => {
    let result = [...batteries];

    // Filter
    if (searchTerm) {
      result = result.filter(b => b.battery_id.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (statusFilter !== 'All') {
      result = result.filter(b => b.health_status === statusFilter);
    }

    // Sort
    result.sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      if (sortConfig.key === 'risk') {
        aValue = riskLevels[a.health_status];
        bValue = riskLevels[b.health_status];
      }

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });

    return result;
  }, [batteries, searchTerm, statusFilter, sortConfig]);

  const SortIcon = ({ columnKey }) => {
    if (sortConfig.key !== columnKey) return <ChevronDown className="w-4 h-4 ml-1 opacity-20 group-hover:opacity-100" />;
    return sortConfig.direction === 'asc' 
      ? <ChevronUp className="w-4 h-4 ml-1 text-slate-700" />
      : <ChevronDown className="w-4 h-4 ml-1 text-slate-700" />;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden mt-6">
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h3 className="text-base font-semibold text-slate-900">Batteries Requiring Attention</h3>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search ID..."
              className="pl-9 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-slate-500 focus:border-slate-500 w-full sm:w-48"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <select
            className="border border-slate-300 rounded-md text-sm py-2 px-3 focus:outline-none focus:ring-1 focus:ring-slate-500 focus:border-slate-500 bg-white"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Near-EOL">Near-EOL</option>
            <option value="Watch">Watch</option>
            <option value="Healthy">Healthy</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer group" onClick={() => handleSort('battery_id')}>
                <div className="flex items-center">Battery ID <SortIcon columnKey="battery_id" /></div>
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer group" onClick={() => handleSort('current_soh')}>
                <div className="flex items-center">Current SOH <SortIcon columnKey="current_soh" /></div>
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer group" onClick={() => handleSort('predicted_rul')}>
                <div className="flex items-center">Predicted RUL <SortIcon columnKey="predicted_rul" /></div>
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer group" onClick={() => handleSort('risk')}>
                <div className="flex items-center">Health Status <SortIcon columnKey="risk" /></div>
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Recommended Action
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {filteredAndSortedBatteries.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-12 text-center text-sm text-slate-500">
                  No batteries found matching your criteria.
                </td>
              </tr>
            ) : (
              filteredAndSortedBatteries.map((battery) => (
                <tr 
                  key={battery.battery_id} 
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/battery/${battery.battery_id}`, { state: { battery } })}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                    {battery.battery_id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                    {(battery.current_soh * 100).toFixed(1)}%
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-medium">
                    {battery.predicted_rul} cycles
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <BatteryStatusBadge status={battery.health_status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                    {battery.recommended_action}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
