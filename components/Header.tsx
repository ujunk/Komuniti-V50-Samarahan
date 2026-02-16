import React from 'react';
import { Theme } from '../types';

interface HeaderProps {
  utcTime: string;
  currentTheme: Theme;
  onThemeChange: (theme: Theme) => void;
  eventName?: string;
  onLogout: () => void;
  stationCallsign?: string;
}

const Header: React.FC<HeaderProps> = ({ 
  utcTime, 
  currentTheme, 
  onThemeChange, 
  eventName, 
  onLogout, 
  stationCallsign
}) => {
  const themeOptions: { id: Theme; label: string; color: string }[] = [
    { id: 'tactical', label: 'Tactical', color: '#4ade80' },
    { id: 'kv50s', label: 'KV50S', color: '#facc15' },
    { id: 'retro', label: 'Retro', color: '#f97316' },
    { id: 'cyber', label: 'Cyber', color: '#d946ef' }
  ];

  return (
    <header className="border-b border-brand-border bg-brand-bg sticky top-0 z-40 backdrop-blur-md bg-opacity-90 transition-all">
      <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-brand-accent rounded-xl flex items-center justify-center shadow-[0_0_20px_var(--brand-glow)] transition-all">
            <div className="relative">
              <i className="fa-solid fa-radio text-black text-2xl"></i>
              <div className="absolute -top-1 -right-1 flex gap-0.5">
                 <span className="w-1 h-1 bg-brand-secondary rounded-full"></span>
              </div>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-black text-white leading-none tracking-tighter glow-text">KV50S <span className="text-brand-secondary">LOGGER</span></h1>
            <div className="flex items-center gap-2 mt-1">
                <p className="text-[10px] text-brand-accent font-bold tracking-[0.3em] uppercase opacity-80">
                {eventName || 'Terminal Interface'}
                </p>
                {stationCallsign && (
                    <span className="text-[10px] bg-brand-bg-soft border border-brand-border px-2 py-0.5 rounded text-slate-400 font-mono uppercase tracking-widest font-bold">
                        ID: {stationCallsign}
                    </span>
                )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Theme Selector */}
          <div className="hidden md:flex items-center gap-2 bg-brand-bg-soft/50 p-1 rounded-lg border border-brand-border">
            {themeOptions.map((theme) => (
              <button
                key={theme.id}
                onClick={() => onThemeChange(theme.id)}
                className={`w-5 h-5 rounded border transition-all ${
                  currentTheme === theme.id 
                    ? 'border-white scale-110 shadow-lg' 
                    : 'border-transparent opacity-30 hover:opacity-100'
                }`}
                style={{ backgroundColor: theme.color }}
              />
            ))}
          </div>

          <div className="flex flex-col items-end">
             <div className="bg-brand-bg-soft border border-brand-border px-4 py-1.5 rounded-lg text-brand-accent font-mono font-bold text-sm shadow-inner text-center transition-all min-w-[170px]">
              {utcTime}
            </div>
            <button 
                onClick={onLogout}
                className="text-[9px] uppercase font-bold text-slate-600 mt-1 tracking-[0.2em] hover:text-red-500 transition-colors flex items-center gap-1.5"
            >
               <i className="fa-solid fa-power-off text-[8px]"></i> Deauthorize
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;