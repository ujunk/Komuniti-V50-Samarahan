import React from 'react';
import { RadioContact } from '../types';

interface HistoryTableProps {
  logs: RadioContact[];
  onDelete: (id: string) => void;
  onEdit: (contact: RadioContact) => void;
}

const HistoryTable: React.FC<HistoryTableProps> = ({ logs, onDelete, onEdit }) => {
  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-600 font-mono py-20">
        <div className="w-16 h-16 border-2 border-dashed border-brand-border rounded-full flex items-center justify-center mb-6 opacity-30">
           <i className="fa-solid fa-satellite-dish text-2xl"></i>
        </div>
        <p className="uppercase tracking-widest text-sm font-bold opacity-30">Waiting for signals...</p>
      </div>
    );
  }

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  };

  return (
    <div className="overflow-x-auto relative">
      <table className="w-full text-left text-sm font-sans">
        <thead>
          <tr className="text-[10px] text-slate-500 uppercase tracking-[0.2em] border-b border-brand-border">
            <th className="px-4 py-4 font-black">UTC Time</th>
            <th className="px-4 py-4 font-black">Station</th>
            <th className="px-4 py-4 font-black">Location / Grid</th>
            <th className="px-4 py-4 font-black">RST</th>
            <th className="px-4 py-4 font-black">Mode</th>
            <th className="px-4 py-4 font-black text-right">Ops</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-border/30">
          {logs.map((log) => (
            <tr key={log.id} className="hover:bg-brand-accent/5 transition-colors group">
              <td className="px-4 py-5 font-mono text-slate-500 font-bold whitespace-nowrap">{formatTime(log.timestamp)}</td>
              <td className="px-4 py-5">
                <div className="flex flex-col">
                  <span className="font-black text-brand-accent tracking-widest bg-brand-accent/5 border border-brand-accent/20 px-3 py-1 rounded-lg w-fit">
                    {log.callsign}
                  </span>
                  {log.fullName && (
                    <span className="text-[10px] font-bold text-slate-500 uppercase mt-1 ml-1 truncate max-w-[120px]" title={log.fullName}>
                      {log.fullName}
                    </span>
                  )}
                </div>
              </td>
              <td className="px-4 py-5">
                <div className="flex flex-col max-w-[180px]">
                  <span className="text-brand-text truncate font-bold" title={log.qth}>{log.qth || '---'}</span>
                  {log.gridSquare && (
                    <span className="text-[10px] text-brand-secondary font-black tracking-widest uppercase">
                      [{log.gridSquare}]
                    </span>
                  )}
                </div>
              </td>
              <td className="px-4 py-5 text-brand-text font-black">{log.signalReport}</td>
              <td className="px-4 py-5 text-slate-500 font-mono">
                <div className="flex flex-col">
                  <span>{log.frequency || '--'}</span>
                  <span className="text-[9px] uppercase tracking-tighter opacity-50">MHz</span>
                </div>
              </td>
              <td className="px-4 py-5">
                <span className="text-[10px] bg-brand-secondary/20 text-brand-secondary px-2 py-1 rounded font-black uppercase tracking-wider">
                  {log.mode}
                </span>
              </td>
              <td className="px-4 py-5 text-right">
                <div className="flex justify-end gap-1">
                  <button onClick={() => onEdit(log)} className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 hover:text-brand-accent hover:bg-brand-accent/10 transition-all">
                    <i className="fa-solid fa-pencil"></i>
                  </button>
                  <button onClick={() => onDelete(log.id)} className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 hover:text-red-500 hover:bg-red-500/10 transition-all">
                    <i className="fa-solid fa-circle-xmark"></i>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default HistoryTable;