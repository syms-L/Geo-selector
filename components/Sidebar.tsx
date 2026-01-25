
import React, { useState, useEffect } from 'react';
import { extractBaseName, parseBaseName } from '../utils/gridHelper';
import { InteractionMode } from '../App';

interface SidebarProps {
  selectedBaseIds: Set<string>;
  extension: string;
  mode: InteractionMode;
  isMaxStrategy: boolean;
  onUpdateSelection: (baseIds: string[]) => void;
  onUpdateExtension: (ext: string) => void;
  onUpdateMode: (mode: InteractionMode) => void;
  onUpdateMaxStrategy: (val: boolean) => void;
  onOpenSettings: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  selectedBaseIds, 
  extension, 
  mode,
  isMaxStrategy,
  onUpdateSelection, 
  onUpdateExtension,
  onUpdateMode,
  onUpdateMaxStrategy,
  onOpenSettings
}) => {
  const [inputText, setInputText] = useState('');
  const [extInput, setExtInput] = useState(extension);

  useEffect(() => {
    const list = Array.from(selectedBaseIds)
      .sort()
      .map(base => base + extension)
      .join('\n');
    setInputText(list);
  }, [selectedBaseIds, extension]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
  };

  const handleExtensionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setExtInput(val);
    if (val === '' || val.startsWith('.')) {
        onUpdateExtension(val);
    }
  };

  const handleApply = () => {
    const baseIds = inputText
      .split('\n')
      .map(line => extractBaseName(line))
      .filter((base): base is string => base !== null);
    
    onUpdateSelection(baseIds);
    if (!extInput.startsWith('.') && extInput !== '') {
        const fixedExt = '.' + extInput;
        setExtInput(fixedExt);
        onUpdateExtension(fixedExt);
    } else {
        onUpdateExtension(extInput);
    }
  };

  const handleExportGeoJSON = () => {
    if (selectedBaseIds.size === 0) {
      alert('Please select at least one region first!');
      return;
    }

    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;

    selectedBaseIds.forEach(id => {
      const cell = parseBaseName(id);
      if (cell) {
        minLon = Math.min(minLon, cell.lonStart, cell.lonEnd);
        maxLon = Math.max(maxLon, cell.lonStart, cell.lonEnd);
        minLat = Math.min(minLat, cell.latStart, cell.latEnd);
        maxLat = Math.max(maxLat, cell.latStart, cell.latEnd);
      }
    });

    const geojson = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            name: "Selection Bounding Box",
            count: selectedBaseIds.size,
            minLon, maxLon, minLat, maxLat
          },
          geometry: {
            type: "Polygon",
            coordinates: [[
              [minLon, minLat],
              [maxLon, minLat],
              [maxLon, maxLat],
              [minLon, maxLat],
              [minLon, minLat]
            ]]
          }
        }
      ]
    };

    const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bbox_export_${new Date().getTime()}.geojson`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-5 flex flex-col h-full space-y-5">
      <div className="flex justify-between items-center mb-1">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Select Mode</label>
        <button 
          onClick={onOpenSettings}
          className="text-slate-400 hover:text-emerald-400 transition-colors p-1"
          title="Grid Settings"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37a1.724 1.724 0 002.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {[
          { id: 'free', label: 'Free Draw', icon: '🎨' },
          { id: 'country', label: 'Country Select', icon: '🌍' },
          { id: 'province', label: 'CN Province', icon: '📍' }
        ].map(m => (
          <button
            key={m.id}
            onClick={() => onUpdateMode(m.id as InteractionMode)}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-all duration-200 text-sm font-medium ${
              mode === m.id 
                ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-900/20' 
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
            }`}
          >
            <span className="text-lg">{m.icon}</span>
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'country' && (
        <div className="flex items-center justify-between bg-slate-900/50 p-3 rounded-lg border border-slate-700 transition-all">
          <div className="flex flex-col">
            <span className="text-sm font-bold text-emerald-400">Max Strategy</span>
            <span className="text-[10px] text-slate-500">Cover all territory boundaries</span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              className="sr-only peer" 
              checked={isMaxStrategy}
              onChange={(e) => onUpdateMaxStrategy(e.target.checked)}
            />
            <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
          </label>
        </div>
      )}

      <div className="h-px bg-slate-700 mx-1" />

      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Suffix Config</label>
        <input 
          type="text"
          value={extInput}
          onChange={handleExtensionChange}
          placeholder=".geojson"
          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-sm font-mono text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        />
      </div>

      <div className="flex-1 flex flex-col min-h-0 space-y-2">
        <div className="flex justify-between items-end">
           <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Selection Output</label>
           <span className="text-[10px] text-emerald-500 font-mono">Count: {selectedBaseIds.size}</span>
        </div>
        <textarea
          className="flex-1 w-full p-4 text-sm font-mono bg-slate-900 border border-slate-700 rounded-xl focus:outline-none resize-none text-slate-300 shadow-inner scrollbar-thin"
          value={inputText}
          onChange={handleInputChange}
          placeholder="e000_n00_e005_n05.geojson"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 pb-2">
        <button
          onClick={handleApply}
          className="col-span-2 bg-emerald-600 hover:bg-emerald-500 text-white py-3 px-4 rounded-xl font-bold transition-all shadow-lg text-sm"
        >
          Apply Changes
        </button>
        <button
          onClick={handleExportGeoJSON}
          className="col-span-2 bg-slate-700 hover:bg-slate-600 text-white py-3 px-4 rounded-xl font-bold transition-all shadow-lg text-sm flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Export BBox GeoJSON
        </button>
        <button
          onClick={() => {
            navigator.clipboard.writeText(inputText);
            alert('Copied!');
          }}
          className="bg-slate-700 hover:bg-slate-600 text-white py-2.5 px-4 rounded-xl font-semibold transition-all text-xs"
        >
          Copy All
        </button>
        <button
          onClick={() => onUpdateSelection([])}
          className="border border-slate-600 hover:border-red-500 text-slate-400 hover:text-red-400 py-2.5 px-4 rounded-xl font-semibold transition-all text-xs"
        >
          Reset List
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
