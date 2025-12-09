import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { PVTResult } from '../types';

interface HistoryChartProps {
  history: PVTResult[];
}

export const HistoryChart: React.FC<HistoryChartProps> = ({ history }) => {
  if (history.length === 0) return <div className="text-center text-slate-400 py-8">Sem histórico disponível</div>;

  const data = history.map((h, i) => ({
    name: `T${i + 1}`,
    rt: h.averageReactionTime,
    timestamp: new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }));

  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorRt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="timestamp" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
          <YAxis hide domain={['dataMin - 50', 'dataMax + 50']} />
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            formatter={(value: number) => [`${value}ms`, 'Reação']}
          />
          <Area type="monotone" dataKey="rt" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRt)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};