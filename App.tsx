
import React, { useState, useCallback, useMemo } from 'react';
import Map from './components/Map';
import Sidebar from './components/Sidebar';
import SettingsModal from './components/SettingsModal';
import { INITIAL_FILENAMES } from './constants';
import { extractBaseName } from './utils/gridHelper';
import { GridSettings } from './types';

export type InteractionMode = 'free' | 'country' | 'province';

const App: React.FC = () => {
  const initialBaseIds = useMemo(() => {
    const bases = new Set<string>();
    INITIAL_FILENAMES.forEach(f => {
      const base = extractBaseName(f);
      if (base) bases.add(base);
    });
    return bases;
  }, []);

  const [selectedBaseIds, setSelectedBaseIds] = useState<Set<string>>(initialBaseIds);
  const [extension, setExtension] = useState('.geojson');
  const [mode, setMode] = useState<InteractionMode>('free');
  const [isMaxStrategy, setIsMaxStrategy] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  const [settings, setSettings] = useState<GridSettings>({
    cellSize: 5,
    namingTemplate: '{W/E_lon1}_{S/N_lat1}_{W/E_lon2}_{S/N_lat2}'
  });

  const handleBatchToggle = useCallback((baseIds: string[], action: 'add' | 'remove' | 'toggle') => {
    setSelectedBaseIds(prev => {
      const next = new Set(prev);
      baseIds.forEach(id => {
        if (action === 'add') next.add(id);
        else if (action === 'remove') next.delete(id);
        else {
          if (next.has(id)) next.delete(id);
          else next.add(id);
        }
      });
      return next;
    });
  }, []);

  const handleSetSelection = useCallback((baseIds: string[]) => {
    setSelectedBaseIds(new Set(baseIds));
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-900 text-slate-100 font-sans">
      <div className="flex-1 relative">
        <Map 
          selectedBaseIds={selectedBaseIds} 
          onBatchToggle={handleBatchToggle}
          mode={mode}
          isMaxStrategy={isMaxStrategy}
          cellSize={settings.cellSize}
          namingTemplate={settings.namingTemplate}
        />
        
        <div className="absolute top-4 left-4 z-10 pointer-events-none">
          <h1 className="text-2xl font-bold text-white drop-shadow-lg flex items-center gap-2">
            <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></span>
            GeoGrid Selector
          </h1>
          <div className="bg-slate-800/80 backdrop-blur-sm p-3 rounded-lg border border-slate-700 mt-2 pointer-events-auto shadow-xl max-w-xs">
             <p className="text-xs text-slate-400 mb-2 uppercase tracking-widest font-bold">Current Control</p>
             <div className="text-sm text-slate-200 space-y-1">
               <div className="flex items-center gap-2">
                 <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded text-[10px] font-bold">SIZE: {settings.cellSize}°</span>
                 {mode === 'free' && <span>🖱️ Select/Toggle</span>}
                 {mode === 'country' && <span>🌍 Click Country</span>}
                 {mode === 'province' && <span>📍 Click Province</span>}
               </div>
               <div className="text-[10px] text-slate-500 italic">Right-Click to Pan | Scroll to Zoom</div>
             </div>
          </div>
        </div>
      </div>
      
      <div className="w-80 h-full border-l border-slate-700 bg-slate-800 shadow-2xl overflow-hidden flex flex-col">
        <Sidebar 
          selectedBaseIds={selectedBaseIds} 
          extension={extension}
          mode={mode}
          isMaxStrategy={isMaxStrategy}
          onUpdateSelection={handleSetSelection}
          onUpdateExtension={setExtension}
          onUpdateMode={setMode}
          onUpdateMaxStrategy={setIsMaxStrategy}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      </div>

      {isSettingsOpen && (
        <SettingsModal 
          settings={settings} 
          onSave={setSettings} 
          onClose={() => setIsSettingsOpen(false)} 
        />
      )}
    </div>
  );
};

export default App;
