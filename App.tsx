import React, { useState, useEffect, useCallback } from 'react';
import { RadioContact, Theme, QRZConfig, SessionInfo } from './types';
import { db } from './db';
import LogForm from './components/LogForm';
import HistoryTable from './components/HistoryTable';
import Header from './components/Header';
import StatsOverview from './components/StatsOverview';

const THEME_KEY = 'kv50s_theme_pref';
const QRZ_KEY = 'kv50s_qrz_config';
const SESSION_KEY = 'kv50s_session_info';
const AUTH_KEY = 'kv50s_is_auth';

const App: React.FC = () => {
  const [logs, setLogs] = useState<RadioContact[]>([]);
  const [utcTime, setUtcTime] = useState<string>('');
  const [currentTheme, setCurrentTheme] = useState<Theme>('tactical');
  const [showSettings, setShowSettings] = useState(false);
  const [showNotepad, setShowNotepad] = useState(false);
  const [editingContact, setEditingContact] = useState<RadioContact | null>(null);
  
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [qrzConfig, setQrzConfig] = useState<QRZConfig>({ username: '', password: '' });
  const [sessionInfo, setSessionInfo] = useState<SessionInfo>({
    eventName: '',
    ncsCallsign: '',
    ncsName: '',
    myGridSquare: ''
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const allLogs = await db.logs.orderBy('timestamp').reverse().toArray();
        setLogs(allLogs);
      } catch (err) { console.error(err); }

      const savedTheme = localStorage.getItem(THEME_KEY) as Theme;
      if (savedTheme) {
        setCurrentTheme(savedTheme);
        document.documentElement.className = `theme-${savedTheme}`;
      }

      const savedQrz = localStorage.getItem(QRZ_KEY);
      if (savedQrz) {
        try { setQrzConfig(JSON.parse(savedQrz)); } catch (e) { console.error(e); }
      }

      const savedSession = localStorage.getItem(SESSION_KEY);
      if (savedSession) {
        try { setSessionInfo(JSON.parse(savedSession)); } catch (e) { console.error(e); }
      }

      const authStatus = localStorage.getItem(AUTH_KEY) === 'true';
      setIsAuthenticated(authStatus);
    };
    loadData();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const loginUrl = `https://xmldata.qrz.com/xml/current/?username=${encodeURIComponent(qrzConfig.username)}&password=${encodeURIComponent(qrzConfig.password)}&agent=KV50S_V1`;
      const loginRes = await fetch(loginUrl);
      const loginText = await loginRes.text();
      const parser = new DOMParser();
      const loginDoc = parser.parseFromString(loginText, "text/xml");
      
      const key = loginDoc.querySelector("Key")?.textContent || loginDoc.querySelector("key")?.textContent;
      const error = loginDoc.querySelector("Error")?.textContent || loginDoc.querySelector("error")?.textContent;

      if (key) {
        setIsAuthenticated(true);
        localStorage.setItem(AUTH_KEY, 'true');
        localStorage.setItem(QRZ_KEY, JSON.stringify(qrzConfig));
        if (!sessionInfo.ncsCallsign) setSessionInfo(prev => ({ ...prev, ncsCallsign: qrzConfig.username.toUpperCase() }));
      } else if (error) {
        setLoginError(`QRZ Error: ${error}`);
      } else {
        setLoginError("Unexpected response from QRZ server.");
      }
    } catch (err) { 
      setLoginError("Network connection failed. Please check your internet."); 
    } finally { 
      setIsLoggingIn(false); 
    }
  };

  const handleLogout = () => {
    if (window.confirm("Deauthorize current station?")) {
      setIsAuthenticated(false);
      localStorage.removeItem(AUTH_KEY);
    }
  };

  const handleThemeChange = (theme: Theme) => {
    setCurrentTheme(theme);
    document.documentElement.className = `theme-${theme}`;
    localStorage.setItem(THEME_KEY, theme);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(QRZ_KEY, JSON.stringify(qrzConfig));
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionInfo));
    setShowSettings(false);
    window.dispatchEvent(new Event('storage'));
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setUtcTime(new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getBandFromFreq = (freqStr: string): string => {
    const freq = parseFloat(freqStr);
    if (isNaN(freq)) return '';
    if (freq >= 1.8 && freq <= 2.0) return '160m';
    if (freq >= 3.5 && freq <= 4.0) return '80m';
    if (freq >= 7.0 && freq <= 7.3) return '40m';
    if (freq >= 10.1 && freq <= 10.15) return '30m';
    if (freq >= 14.0 && freq <= 14.35) return '20m';
    if (freq >= 18.068 && freq <= 18.168) return '17m';
    if (freq >= 21.0 && freq <= 21.45) return '15m';
    if (freq >= 24.89 && freq <= 24.99) return '12m';
    if (freq >= 28.0 && freq <= 29.7) return '10m';
    if (freq >= 50.0 && freq <= 54.0) return '6m';
    if (freq >= 144.0 && freq <= 148.0) return '2m';
    if (freq >= 430.0 && freq <= 450.0) return '70cm';
    return '';
  };

  const generateADIF = useCallback(() => {
    if (logs.length === 0) return '';
    
    let output = `ADIF Export from KV50S Samarahan Logger\nGenerated: ${new Date().toISOString()}\n<ADIF_VER:5>3.1.4\n<PROGRAMID:12>KV50S_LOGGER\n<EOH>\n\n`;
    const sortedLogs = logs.slice().sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    const records = sortedLogs.map(log => {
      const date = new Date(log.timestamp);
      const qsoDate = date.getUTCFullYear().toString() + 
                     (date.getUTCMonth() + 1).toString().padStart(2, '0') + 
                     date.getUTCDate().toString().padStart(2, '0');
      const timeOn = date.getUTCHours().toString().padStart(2, '0') + 
                    date.getUTCMinutes().toString().padStart(2, '0') + 
                    date.getUTCSeconds().toString().padStart(2, '0');
      
      const band = getBandFromFreq(log.frequency || '');
      const stationCall = qrzConfig.username.toUpperCase();
      const operatorCall = sessionInfo.ncsCallsign || stationCall;
      
      let freqValue = log.frequency || '';
      if (freqValue.includes('.')) {
        const floatFreq = parseFloat(freqValue);
        if (floatFreq < 30) freqValue = Math.round(floatFreq * 1000).toString();
      }

      let record = `<QSO_DATE:8>${qsoDate} `;
      record += `<TIME_ON:6>${timeOn} `;
      record += `<TIME_OFF:6>${timeOn} `; 
      record += `<CALL:${log.callsign.length}>${log.callsign.toUpperCase()} `;
      
      if (freqValue) record += `<FREQ:${freqValue.length}>${freqValue} `;
      if (band) record += `<BAND:${band.length}>${band} `;
      if (log.mode) record += `<MODE:${log.mode.length}>${log.mode.toUpperCase()} `;
      
      record += `<RST_SENT:${log.signalReport.length}>${log.signalReport} `;
      record += `<RST_RCVD:${log.signalReport.length}>${log.signalReport} `; 
      
      record += `<STATION_CALLSIGN:${stationCall.length}>${stationCall} `;
      record += `<OPERATOR:${operatorCall.length}>${operatorCall} `;
      
      if (sessionInfo.myGridSquare) record += `<MY_GRIDSQUARE:${sessionInfo.myGridSquare.length}>${sessionInfo.myGridSquare.toUpperCase()} `;
      
      const remoteGrid = log.gridSquare || '';
      record += `<GRIDSQUARE:${remoteGrid.length}>${remoteGrid.toUpperCase()} `;
      
      record += `<EOR>\n`;
      return record;
    }).join('');

    return output + records;
  }, [logs, qrzConfig, sessionInfo]);

  const exportADIF = useCallback(() => {
    const adifContent = generateADIF();
    if (!adifContent) return;
    const blob = new Blob([adifContent], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kv50s_${sessionInfo.eventName.replace(/\s+/g, '_') || 'log'}_${new Date().toISOString().slice(0,10)}.adi`;
    link.click();
  }, [generateADIF, sessionInfo]);

  const generateReportText = () => {
    const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
    let report = `*** AMATEUR RADIO LOG REPORT (KV50S SAMARAHAN) ***\n`;
    report += `DATE: ${dateStr}\n`;
    if (sessionInfo.eventName) report += `EVENT: ${sessionInfo.eventName.toUpperCase()}\n`;
    if (sessionInfo.ncsCallsign) report += `NCS: ${sessionInfo.ncsCallsign}\n`;
    report += `TOTAL CONTACTS: ${logs.length}\n`;
    report += `------------------------------------------\n\n`;

    logs.slice().reverse().forEach((log, index) => {
      const time = new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      const gridInfo = log.gridSquare ? ` [GRID: ${log.gridSquare}]` : '';
      report += `${(index + 1).toString().padStart(2, '0')}. [${time}] ${log.callsign.padEnd(8)} | RST: ${log.signalReport} | ${log.mode} | ${log.qth || 'N/A'}${gridInfo}\n`;
    });

    report += `\n------------------------------------------\n`;
    report += `73 de ${sessionInfo.ncsCallsign || 'KV50S'}`;
    return report;
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generateReportText());
    alert("Report copied to clipboard!");
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-brand-accent/10 border border-brand-accent rounded-full mb-6 shadow-[0_0_30px_rgba(74,222,128,0.2)]">
                <i className="fa-solid fa-tower-broadcast text-brand-accent text-3xl animate-pulse"></i>
            </div>
            <h1 className="text-3xl font-black text-white glow-text tracking-tighter uppercase">Station Authorize</h1>
            <p className="text-slate-500 font-mono text-[10px] mt-2 uppercase tracking-[0.3em]">KV50S // Samarahan Database Terminal</p>
          </div>
          <div className="bg-brand-bg-soft border border-brand-border rounded-2xl p-8 glow-border relative overflow-hidden">
            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">QRZ Username</label>
                <input type="text" value={qrzConfig.username} onChange={e => setQrzConfig({...qrzConfig, username: e.target.value})} className="w-full bg-brand-bg border border-brand-border rounded-xl p-4 text-brand-accent font-mono focus:border-brand-accent focus:outline-none" placeholder="9M2XYZ" required />
              </div>
              <div>
                <div className="flex justify-between items-center mb-2 ml-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">XML API Password</label>
                  <a href="https://www.qrz.com/forgot" target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-brand-secondary/70 hover:text-brand-secondary uppercase tracking-widest transition-colors">Forgot?</a>
                </div>
                <input type="password" value={qrzConfig.password} onChange={e => setQrzConfig({...qrzConfig, password: e.target.value})} className="w-full bg-brand-bg border border-brand-border rounded-xl p-4 text-brand-accent font-mono focus:border-brand-accent focus:outline-none" placeholder="••••••••" required />
                <p className="mt-2 text-[9px] text-slate-500 italic px-1 leading-relaxed">Note: Use your QRZ XML Logbook API password, not necessarily your main site password.</p>
              </div>
              {loginError && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
                    <i className="fa-solid fa-circle-exclamation"></i>
                    {loginError}
                  </p>
                </div>
              )}
              <button type="submit" disabled={isLoggingIn} className="w-full bg-brand-accent text-black font-black py-5 rounded-xl uppercase tracking-widest text-sm shadow-lg shadow-brand-accent/20 active:scale-[0.98] transition-transform">
                {isLoggingIn ? "Authenticating..." : "Establish Link"}
              </button>
            </form>
          </div>
          <p className="text-center mt-8 text-slate-600 font-mono text-[9px] uppercase tracking-widest">
            Licensed to the Komuniti V50 Samarahan
          </p>
          <footer className="mt-12 text-center pb-4">
            <p className="text-[10px] font-mono text-slate-700 uppercase tracking-[0.3em]">
              Developed by <span className="text-brand-accent/60 font-black">9M8ZAL</span>
            </p>
          </footer>
        </div>
      </div>
    );
  }

  const addLog = async (newContact: Omit<RadioContact, 'id' | 'timestamp'>) => {
    const contact: RadioContact = { ...newContact, id: crypto.randomUUID(), timestamp: new Date().toISOString() };
    try {
      await db.logs.add(contact);
      setLogs([contact, ...logs]);
    } catch (err) { alert("Failed to save log."); }
  };

  const updateLog = async (updatedContact: RadioContact) => {
    try {
      await db.logs.put(updatedContact);
      setLogs(logs.map(l => l.id === updatedContact.id ? updatedContact : l));
      setEditingContact(null);
    } catch (err) { console.error(err); }
  };

  return (
    <div className="min-h-screen font-sans text-brand-text selection:bg-brand-accent selection:text-black flex flex-col">
      <Header 
        utcTime={utcTime} 
        currentTheme={currentTheme} 
        onThemeChange={handleThemeChange}
        eventName={sessionInfo.eventName}
        onLogout={handleLogout}
        stationCallsign={qrzConfig.username}
      />
      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8 flex-grow">
        <div className="flex justify-between items-center -mb-4">
          <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            <span className="flex items-center gap-1"><i className="fa-solid fa-user-tie text-brand-accent"></i> NCS: {sessionInfo.ncsCallsign || 'None'}</span>
            <span className="flex items-center gap-1 border-l border-brand-border pl-4"><i className="fa-solid fa-calendar-check text-brand-secondary"></i> EVENT: {sessionInfo.eventName || 'Routine'}</span>
          </div>
          <button onClick={() => setShowSettings(true)} className="text-slate-500 hover:text-brand-accent transition-colors flex items-center gap-2 text-xs font-bold uppercase tracking-widest"><i className="fa-solid fa-sliders"></i> Configuration</button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-8">
            <section className={`bg-brand-bg-soft border rounded-xl p-6 glow-border relative overflow-hidden transition-all duration-500 ${editingContact ? 'border-brand-accent shadow-[0_0_30px_rgba(74,222,128,0.2)]' : 'border-brand-border'}`}>
               <h2 className="text-xl font-bold text-brand-accent mb-6 flex items-center gap-2 glow-text">
                 <i className={`fa-solid ${editingContact ? 'fa-edit' : 'fa-pen-nib'}`}></i> {editingContact ? 'EDIT' : 'LOG'} ENTRY
               </h2>
               <LogForm onAdd={addLog} editingContact={editingContact} onUpdate={updateLog} onCancelEdit={() => setEditingContact(null)} />
            </section>
            <StatsOverview logs={logs} />
          </div>
          <div className="lg:col-span-2">
            <section className="bg-brand-bg-soft border border-brand-border rounded-xl p-6 glow-border min-h-[600px] flex flex-col">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2 uppercase tracking-widest">
                  <i className="fa-solid fa-clock-rotate-left text-brand-secondary"></i> History Log
                </h2>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setShowNotepad(true)} disabled={logs.length === 0} className="px-4 py-2 bg-brand-secondary text-white font-bold rounded-lg text-xs uppercase flex items-center gap-2"><i className="fa-solid fa-share-nodes"></i> Share Report</button>
                  <button onClick={exportADIF} disabled={logs.length === 0} className="px-4 py-2 bg-brand-accent text-black font-bold rounded-lg text-xs uppercase flex items-center gap-2"><i className="fa-solid fa-file-export"></i> ADIF</button>
                  <button onClick={() => { if(window.confirm('Clear all logs?')) { db.logs.clear(); setLogs([]); } }} disabled={logs.length === 0} className="px-4 py-2 border border-brand-secondary text-brand-secondary font-bold rounded-lg text-xs uppercase">Clear All</button>
                </div>
              </div>
              <HistoryTable logs={logs} onDelete={async (id) => { if(window.confirm('Delete log?')) { await db.logs.delete(id); setLogs(logs.filter(l => l.id !== id)); } }} onEdit={setEditingContact} />
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t border-brand-border bg-brand-bg-soft/30 py-6 mt-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-[10px] font-mono text-slate-600 uppercase tracking-[0.4em]">
            Developed by <span className="text-brand-accent font-black">9M8ZAL</span>
          </p>
        </div>
      </footer>

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-brand-bg border border-brand-border rounded-xl p-8 max-w-lg w-full shadow-2xl relative">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-xl font-bold text-brand-accent uppercase flex items-center gap-2"><i className="fa-solid fa-gears"></i> Station Setup</h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-500 hover:text-white"><i className="fa-solid fa-times text-xl"></i></button>
            </div>
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="space-y-4">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-brand-border pb-2">Session Info</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">Event Name</label>
                    <input type="text" value={sessionInfo.eventName} onChange={e => setSessionInfo({...sessionInfo, eventName: e.target.value})} className="w-full bg-brand-bg-soft border border-brand-border rounded-lg p-3 text-white outline-none" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">My Grid Square</label>
                    <input type="text" value={sessionInfo.myGridSquare} onChange={e => setSessionInfo({...sessionInfo, myGridSquare: e.target.value.toUpperCase()})} placeholder="OI77QJ" className="w-full bg-brand-bg-soft border border-brand-border rounded-lg p-3 text-white outline-none font-mono" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">NCS Callsign</label>
                    <input type="text" value={sessionInfo.ncsCallsign} onChange={e => setSessionInfo({...sessionInfo, ncsCallsign: e.target.value.toUpperCase()})} className="w-full bg-brand-bg-soft border border-brand-border rounded-lg p-3 text-white font-mono" />
                  </div>
                </div>
              </div>
              <button type="submit" className="w-full bg-brand-accent text-black font-bold py-4 rounded-lg uppercase text-xs">Save Configuration</button>
            </form>
          </div>
        </div>
      )}

      {showNotepad && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-brand-bg border border-brand-border rounded-xl p-6 max-w-2xl w-full flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-brand-accent uppercase flex items-center gap-2"><i className="fa-solid fa-clipboard-list"></i> Summary</h3>
              <button onClick={() => setShowNotepad(false)} className="text-slate-500 hover:text-white"><i className="fa-solid fa-times text-xl"></i></button>
            </div>
            <div className="flex-grow overflow-y-auto bg-black/50 border border-brand-border rounded-lg p-4 font-mono text-sm text-brand-accent/90 whitespace-pre-wrap">
              {generateReportText()}
            </div>
            <div className="flex gap-4 mt-6">
              <button onClick={copyToClipboard} className="flex-1 bg-brand-accent text-black font-bold py-3 rounded-lg uppercase text-xs">Copy Report</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;