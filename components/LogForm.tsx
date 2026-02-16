import React, { useState, useEffect } from 'react';
import { RadioContact, Mode, QRZConfig } from '../types';

interface LogFormProps {
  onAdd: (contact: Omit<RadioContact, 'id' | 'timestamp' | 'synced'>) => void;
  editingContact: RadioContact | null;
  onUpdate: (contact: RadioContact) => void;
  onCancelEdit: () => void;
}

// Memory cache for session key to avoid redundant logins
let cachedSessionKey: string | null = null;

const LogForm: React.FC<LogFormProps> = ({ onAdd, editingContact, onUpdate, onCancelEdit }) => {
  const [formData, setFormData] = useState({
    callsign: '',
    fullName: '',
    signalReport: '59',
    qth: '',
    gridSquare: '',
    wx: '',
    frequency: '',
    mode: 'SSB' as Mode,
    notes: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [hasConfig, setHasConfig] = useState(false);

  // Sync with editingContact when it changes
  useEffect(() => {
    if (editingContact) {
      setFormData({
        callsign: editingContact.callsign,
        fullName: editingContact.fullName || '',
        signalReport: editingContact.signalReport,
        qth: editingContact.qth,
        gridSquare: editingContact.gridSquare || '',
        wx: editingContact.wx,
        frequency: editingContact.frequency || '',
        mode: (editingContact.mode as Mode) || 'SSB',
        notes: editingContact.notes || ''
      });
    } else {
      setFormData(prev => ({
        ...prev,
        callsign: '',
        fullName: '',
        qth: '',
        gridSquare: '',
        notes: ''
      }));
    }
  }, [editingContact]);

  useEffect(() => {
    const checkConfig = () => {
      const savedQrz = localStorage.getItem('kv50s_qrz_config');
      if (savedQrz) {
        try {
          const config: QRZConfig = JSON.parse(savedQrz);
          setHasConfig(!!(config.username && config.password));
        } catch (e) {
          setHasConfig(false);
        }
      } else {
        setHasConfig(false);
      }
    };

    checkConfig();
    window.addEventListener('storage', checkConfig);
    return () => window.removeEventListener('storage', checkConfig);
  }, []);

  const lookupQRZ = async (callsign: string) => {
    if (!callsign || callsign.length < 3) return;

    const savedQrz = localStorage.getItem('kv50s_qrz_config');
    if (!savedQrz) return;

    const config: QRZConfig = JSON.parse(savedQrz);
    if (!config.username || !config.password) return;

    setIsLoading(true);
    const parser = new DOMParser();

    try {
      if (!cachedSessionKey) {
        const loginUrl = `https://xmldata.qrz.com/xml/current/?username=${encodeURIComponent(config.username)}&password=${encodeURIComponent(config.password)}&agent=KV50S_V1`;
        const loginRes = await fetch(loginUrl);
        const loginText = await loginRes.text();
        const loginDoc = parser.parseFromString(loginText, "text/xml");
        const key = loginDoc.querySelector("Key")?.textContent || loginDoc.querySelector("key")?.textContent;
        if (key) {
          cachedSessionKey = key;
        } else {
          throw new Error("QRZ Login Failed");
        }
      }

      const lookupUrl = `https://xmldata.qrz.com/xml/current/?s=${cachedSessionKey}&callsign=${encodeURIComponent(callsign)}`;
      const lookupRes = await fetch(lookupUrl);
      const lookupText = await lookupRes.text();
      const lookupDoc = parser.parseFromString(lookupText, "text/xml");

      if (lookupDoc.querySelector("Error")?.textContent?.includes("Session timeout")) {
        cachedSessionKey = null;
        return lookupQRZ(callsign);
      }

      const fname = lookupDoc.querySelector("fname")?.textContent || "";
      const name = lookupDoc.querySelector("name")?.textContent || "";
      const city = lookupDoc.querySelector("addr2")?.textContent || "";
      const state = lookupDoc.querySelector("state")?.textContent || "";
      const country = lookupDoc.querySelector("country")?.textContent || "";
      const grid = lookupDoc.querySelector("grid")?.textContent || lookupDoc.querySelector("Grid")?.textContent || "";

      const locationParts = [city, state, country].filter(Boolean).join(", ");

      setFormData(prev => ({
        ...prev,
        fullName: `${fname} ${name}`.trim(),
        qth: locationParts || prev.qth,
        gridSquare: grid ? grid.toUpperCase() : prev.gridSquare
      }));

    } catch (error) {
      console.error("QRZ Lookup Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.callsign) return;
    
    if (editingContact) {
      onUpdate({
        ...editingContact,
        ...formData,
        callsign: formData.callsign.toUpperCase()
      });
    } else {
      onAdd({
        ...formData,
        callsign: formData.callsign.toUpperCase()
      });
      
      setFormData(prev => ({
        ...prev,
        callsign: '',
        fullName: '',
        qth: '',
        gridSquare: '',
        notes: ''
      }));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const finalValue = (name === 'callsign' || name === 'gridSquare') ? value.toUpperCase() : value;
    setFormData(prev => ({ ...prev, [name]: finalValue }));
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.name === 'callsign' && !editingContact) {
      lookupQRZ(formData.callsign);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.currentTarget.name === 'callsign') {
      lookupQRZ(formData.callsign);
    }
  };

  const inputClasses = "w-full bg-brand-bg border border-brand-border rounded-lg p-3 text-brand-text focus:outline-none focus:border-brand-accent transition-all placeholder:text-slate-700 text-sm font-mono";
  const labelClasses = "block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 relative">
          <label className={labelClasses}>Station Callsign</label>
          <div className="relative group">
            <input
              type="text"
              name="callsign"
              value={formData.callsign}
              onChange={handleChange}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              placeholder="9M2XYZ"
              className={`${inputClasses} text-2xl font-black tracking-[0.2em] text-brand-accent uppercase pr-20`}
              required
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
              {isLoading ? (
                <div className="text-brand-accent px-2">
                  <i className="fa-solid fa-circle-notch fa-spin"></i>
                </div>
              ) : (
                hasConfig && formData.callsign.length >= 3 && (
                  <button
                    type="button"
                    onClick={() => lookupQRZ(formData.callsign)}
                    title="Lookup on QRZ"
                    className="h-8 w-8 rounded-md bg-brand-bg-soft border border-brand-border text-brand-accent hover:bg-brand-accent hover:text-black transition-all flex items-center justify-center shadow-lg"
                  >
                    <i className="fa-solid fa-search text-xs"></i>
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        <div className="col-span-2">
          <label className={labelClasses}>Operator Full Name</label>
          <input
            type="text"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Auto-filled from QRZ"
            className={`${inputClasses} border-dashed opacity-90`}
          />
        </div>

        <div>
          <label className={labelClasses}>Signal (RST)</label>
          <input type="text" name="signalReport" value={formData.signalReport} onChange={handleChange} className={inputClasses} />
        </div>

        <div>
          <label className={labelClasses}>Mode</label>
          <select name="mode" value={formData.mode} onChange={handleChange} className={inputClasses}>
            <option value="SSB">SSB</option>
            <option value="CW">CW</option>
            <option value="FT8">FT8</option>
            <option value="FM">FM</option>
            <option value="AM">AM</option>
            <option value="RTTY">RTTY</option>
          </select>
        </div>

        <div>
          <label className={labelClasses}>Freq (MHz)</label>
          <input type="text" name="frequency" value={formData.frequency} onChange={handleChange} placeholder="14.250" className={inputClasses} />
        </div>

        <div>
          <label className={labelClasses}>Weather (WX)</label>
          <input type="text" name="wx" value={formData.wx} onChange={handleChange} placeholder="Clear 30C" className={inputClasses} />
        </div>

        <div className="col-span-1">
          <label className={labelClasses}>Grid Square</label>
          <input 
            type="text" 
            name="gridSquare" 
            value={formData.gridSquare} 
            onChange={handleChange} 
            placeholder="Lookup Required" 
            className={`${inputClasses} font-bold text-brand-secondary tracking-widest ${formData.gridSquare ? 'border-brand-secondary/40 bg-brand-secondary/5' : ''}`}
            maxLength={6}
          />
        </div>

        <div className="col-span-1">
          <label className={labelClasses}>Location (QTH)</label>
          <input 
            type="text" 
            name="qth" 
            value={formData.qth} 
            onChange={handleChange} 
            placeholder="Auto-filled QTH" 
            className={inputClasses} 
          />
        </div>

        <div className="col-span-2">
          <label className={labelClasses}>Notes</label>
          <textarea name="notes" value={formData.notes} onChange={handleChange} placeholder="..." className={`${inputClasses} h-20 resize-none`} />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <button
          type="submit"
          className="w-full font-black py-4 rounded-xl shadow-lg hover:brightness-110 transform active:scale-[0.98] transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-sm bg-brand-accent text-black"
        >
          <i className={`fa-solid ${editingContact ? 'fa-save' : 'fa-plus-circle'}`}></i>
          {editingContact ? 'Update Record' : 'Commit Entry'}
        </button>
        
        {editingContact && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="w-full border border-brand-border text-slate-500 font-bold py-3 rounded-xl hover:bg-white/5 uppercase text-xs tracking-widest transition-all"
          >
            Cancel Edit
          </button>
        )}
      </div>
    </form>
  );
};

export default LogForm;