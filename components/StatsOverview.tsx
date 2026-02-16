import React from 'react';
import { RadioContact } from '../types';

interface StatsOverviewProps {
  logs: RadioContact[];
}

const StatsOverview: React.FC<StatsOverviewProps> = ({ logs }) => {
  const totalLogs = logs.length;
  const uniqueCallsigns = new Set(logs.map(l => l.callsign)).size;
  
  const modeCounts = logs.reduce((acc, log) => {
    const m = log.mode || 'N/A';
    acc[m] = (acc[m] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topMode = Object.keys(modeCounts).sort((a, b) => modeCounts[b] - modeCounts[a])[0] || '--';

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="bg-brand-bg-soft border border-brand-border p-6 rounded-xl glow-border flex flex-col items-center justify-center space-y-2 group transition-all hover:border-brand-accent">
        <span className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-black">LOGGED QX</span>
        <span className="text-4xl font-black text-brand-accent glow-text transition-transform group-hover:scale-110">{totalLogs}</span>
      </div>
      <div className="bg-brand-bg-soft border border-brand-border p-6 rounded-xl glow-border flex flex-col items-center justify-center space-y-2 group transition-all hover:border-brand-secondary">
        <span className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-black">STATIONS</span>
        <span className="text-4xl font-black text-brand-secondary transition-transform group-hover:scale-110">{uniqueCallsigns}</span>
      </div>
      <div className="bg-brand-bg-soft border border-brand-border p-5 rounded-xl glow-border flex flex-col space-y-3 col-span-2">
        <div className="flex justify-between items-end w-full">
            <div>
               <span className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-black block mb-1">TOP MODE</span>
               <span className="text-white font-black text-lg bg-brand-accent/10 border border-brand-accent/20 px-3 py-0.5 rounded-lg">{topMode}</span>
            </div>
            <i className="fa-solid fa-chart-simple text-brand-accent opacity-20 text-3xl"></i>
        </div>
        <div className="w-full bg-brand-bg border border-brand-border h-2 rounded-full overflow-hidden p-0.5">
            <div 
              className="bg-brand-accent h-full rounded-full shadow-[0_0_10px_var(--brand-glow)] transition-all duration-1000" 
              style={{width: totalLogs > 0 ? '100%' : '0%'}}
            ></div>
        </div>
      </div>
    </div>
  );
};

export default StatsOverview;