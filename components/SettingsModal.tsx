
import React, { useState } from 'react';
import { GridSettings } from '../types';
import { generateBaseName } from '../utils/gridHelper';

interface SettingsModalProps {
  settings: GridSettings;
  onSave: (settings: GridSettings) => void;
  onClose: () => void;
}

const DEFAULT_TEMPLATE = '{W/E_lon1}_{S/N_lat1}_{W/E_lon2}_{S/N_lat2}';

const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onSave, onClose }) => {
  const [localSettings, setLocalSettings] = useState<GridSettings>({ ...settings });
  const [isLocked, setIsLocked] = useState(true);

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  const handleRestoreDefault = () => {
    setLocalSettings(prev => ({ ...prev, namingTemplate: DEFAULT_TEMPLATE }));
  };

  const previewName = generateBaseName(
    75, 
    20, 
    75 + localSettings.cellSize, 
    20 - localSettings.cellSize, 
    localSettings.namingTemplate
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md transition-all" onClick={onClose}>
      <div 
        className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
            Grid Settings
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l18 18" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Cell Size */}
          <div className="space-y-3">
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-widest">
              Cell Size (Degrees)
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 5, 10].map(size => (
                <button
                  key={size}
                  onClick={() => setLocalSettings(prev => ({ ...prev, cellSize: size }))}
                  className={`py-2 text-sm font-bold rounded-lg border transition-all ${
                    localSettings.cellSize === size 
                      ? 'bg-emerald-600 border-emerald-500 text-white' 
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {size}°
                </button>
              ))}
            </div>
          </div>

          {/* Naming Template */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="block text-sm font-bold text-slate-300 uppercase tracking-widest">
                Base Naming Format
              </label>
              <button 
                onClick={handleRestoreDefault}
                className="text-[10px] text-emerald-500 hover:text-emerald-400 font-bold uppercase transition-colors"
              >
                Restore Default
              </button>
            </div>
            
            <div className="relative group">
              <input 
                type="text"
                value={localSettings.namingTemplate}
                disabled={isLocked}
                onChange={(e) => setLocalSettings(prev => ({ ...prev, namingTemplate: e.target.value }))}
                className={`w-full bg-slate-900 border rounded-lg p-3 pr-10 text-sm font-mono transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  isLocked 
                    ? 'border-slate-700 text-slate-500 cursor-not-allowed' 
                    : 'border-emerald-500/50 text-emerald-400'
                }`}
                placeholder="{W/E_lon1}_{S/N_lat1}_{W/E_lon2}_{S/N_lat2}"
              />
              <button 
                onClick={() => setIsLocked(!isLocked)}
                className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
                  isLocked ? 'text-slate-500 hover:text-slate-300' : 'text-emerald-500 hover:text-emerald-400'
                }`}
                title={isLocked ? "Unlock Format" : "Lock Format"}
              >
                {isLocked ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            </div>

            <div className="text-[10px] text-slate-500 space-y-1 bg-slate-900/50 p-3 rounded-lg border border-slate-700">
              <p className="font-bold text-slate-400">Available Placeholders:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li><code className="text-emerald-500">{`{W/E_lon1}`}</code>: Prefixed & Padded (e.g., e075)</li>
                <li><code className="text-emerald-500">{`{S/N_lat1}`}</code>: Prefixed & Padded (e.g., n20)</li>
                <li><code className="text-emerald-500">{`{lon1}`}</code>: Raw Value (e.g., 75)</li>
                <li><code className="text-emerald-500">{`{lat1}`}</code>: Raw Value (e.g., 20)</li>
              </ul>
            </div>
          </div>

          <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl">
             <div className="flex gap-3">
               <div className="mt-0.5 text-emerald-400">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                 </svg>
               </div>
               <div className="overflow-hidden">
                 <h4 className="text-xs font-bold text-emerald-400 mb-1">Preview</h4>
                 <p className="text-[11px] text-slate-300 font-mono truncate">
                   {previewName}
                 </p>
               </div>
             </div>
          </div>
        </div>

        <div className="px-6 py-5 bg-slate-900/50 border-t border-slate-700 flex gap-3">
          <button 
            onClick={handleSave}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all active:scale-95"
          >
            Save Settings
          </button>
          <button 
            onClick={onClose}
            className="px-6 bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl transition-all"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
