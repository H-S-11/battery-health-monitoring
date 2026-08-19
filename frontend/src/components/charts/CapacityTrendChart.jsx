import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';

export default function CapacityTrendChart({ data }) {
  // We want to highlight the 70% rated capacity threshold
  // Assuming the first cycle is 100% SOH, the threshold is the value where SOH = 0.70
  // SOH = Capacity / Rated_Capacity, so Rated_Capacity = Capacity / SOH
  
  if (!data || data.length === 0) return null;
  
  const ratedCapacity = data[0].Capacity_Ah / data[0].SOH;
  const eolThreshold = ratedCapacity * 0.70;

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{
            top: 5,
            right: 20,
            left: -20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis 
            dataKey="Cycle" 
            tick={{ fill: '#64748b', fontSize: 12 }} 
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
            minTickGap={30}
          />
          <YAxis 
            domain={['auto', 'auto']} 
            tick={{ fill: '#64748b', fontSize: 12 }} 
            axisLine={false}
            tickLine={false}
          />
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            labelStyle={{ fontWeight: 'bold', color: '#0f172a' }}
            itemStyle={{ color: '#3b82f6' }}
            formatter={(value) => [value.toFixed(4) + ' Ah', 'Capacity']}
            labelFormatter={(label) => `Cycle ${label}`}
          />
          <ReferenceLine 
            y={eolThreshold} 
            stroke="#ef4444" 
            strokeDasharray="4 4" 
            label={{ position: 'top', value: 'EOL Threshold (70%)', fill: '#ef4444', fontSize: 12, dx: 60 }} 
          />
          <Line 
            type="monotone" 
            dataKey="Capacity_Ah" 
            stroke="#0f172a" 
            strokeWidth={2}
            dot={false} 
            activeDot={{ r: 6, fill: '#0f172a', stroke: '#fff', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
