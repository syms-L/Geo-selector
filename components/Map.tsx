
import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { feature, mesh } from 'topojson-client';
import { SelectionBox, GridCell } from '../types';
import { generateBaseName, parseBaseName } from '../utils/gridHelper';
import { InteractionMode } from '../App';

interface MapProps {
  selectedBaseIds: Set<string>;
  onBatchToggle: (baseIds: string[], action: 'add' | 'remove' | 'toggle') => void;
  mode: InteractionMode;
  isMaxStrategy: boolean;
  cellSize: number;
  namingTemplate: string;
}

const Map: React.FC<MapProps> = ({ 
  selectedBaseIds, 
  onBatchToggle, 
  mode, 
  isMaxStrategy, 
  cellSize,
  namingTemplate
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [selection, setSelection] = useState<SelectionBox | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);

  const [worldData, setWorldData] = useState<{ land: any; countries: any; borders: any } | null>(null);
  const [chinaData, setChinaData] = useState<{ provinces: any; borders: any } | null>(null);

  const zoomRef = useRef<any>(null);

  useEffect(() => {
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => {
        const land = (feature as any)(data, data.objects.land);
        const countries = (feature as any)(data, data.objects.countries);
        const borders = (mesh as any)(data, data.objects.countries, (a: any, b: any) => a !== b);
        setWorldData({ land, countries, borders });
      });

    fetch('https://cdn.jsdelivr.net/npm/china-atlas@0.0.3/china.json')
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => {
        const provinces = (feature as any)(data, data.objects.provinces);
        const borders = (mesh as any)(data, data.objects.provinces, (a: any, b: any) => a !== b);
        setChinaData({ provinces, borders });
      });
  }, []);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const projection = useMemo(() => {
    return d3.geoEquirectangular()
      .scale(dimensions.width / (2 * Math.PI))
      .translate([dimensions.width / 2, dimensions.height / 2]);
  }, [dimensions]);

  const path = d3.geoPath().projection(projection);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 150])
      .filter((event) => {
        if (event.type === 'mousedown') return event.button === 2;
        return true; 
      })
      .on('zoom', (event) => setZoomTransform(event.transform));

    zoomRef.current = zoom;
    svg.call(zoom);

    const preventContext = (e: MouseEvent) => e.preventDefault();
    svgRef.current.addEventListener('contextmenu', preventContext);
    return () => svgRef.current?.removeEventListener('contextmenu', preventContext);
  }, [dimensions]);

  useEffect(() => {
    if (!svgRef.current || !zoomRef.current || mode !== 'province') return;
    const svg = d3.select(svgRef.current);
    const center: [number, number] = [105, 30]; 
    const p = projection(center);
    if (p) {
      const t = d3.zoomIdentity.translate(dimensions.width / 2, dimensions.height / 2).scale(4).translate(-p[0], -p[1]);
      svg.transition().duration(750).call(zoomRef.current.transform, t);
    }
  }, [mode, dimensions, projection]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || mode !== 'free') return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    setIsDragging(true);
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setSelection({ x1: x, y1: y, x2: x, y2: y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !selection) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setSelection(prev => prev ? { ...prev, x2: x, y2: y } : null);
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    
    if (isDragging && selection) {
      const dx = Math.abs(selection.x2 - selection.x1);
      const dy = Math.abs(selection.y2 - selection.y1);
      if (dx < 3 && dy < 3) {
        processClickSelection(e);
      } else {
        processFreeSelection();
      }
    } else {
      processFeatureSelection(e);
    }
    
    setIsDragging(false);
    setSelection(null);
  };

  const processClickSelection = (e: React.MouseEvent) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left - zoomTransform.x) / zoomTransform.k;
    const y = (e.clientY - rect.top - zoomTransform.y) / zoomTransform.k;
    const point = projection.invert!([x, y]);
    if (!point) return;

    const lonBase = Math.floor(point[0] / cellSize) * cellSize;
    const latBase = Math.floor(point[1] / cellSize) * cellSize;
    const cellId = generateBaseName(lonBase, latBase + cellSize, lonBase + cellSize, latBase, namingTemplate);
    onBatchToggle([cellId], 'toggle');
  };

  const processFreeSelection = () => {
    if (!selection) return;
    const invert = (x: number, y: number): [number, number] | null => {
      const px = (x - zoomTransform.x) / zoomTransform.k;
      const py = (y - zoomTransform.y) / zoomTransform.k;
      return projection.invert!([px, py]);
    };

    const nw = invert(Math.min(selection.x1, selection.x2), Math.min(selection.y1, selection.y2));
    const se = invert(Math.max(selection.x1, selection.x2), Math.max(selection.y1, selection.y2));

    if (nw && se) {
      onBatchToggle(getGridRange(nw[0], se[0], se[1], nw[1]), 'add');
    }
  };

  const processFeatureSelection = (e: React.MouseEvent) => {
    if (mode === 'free') return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left - zoomTransform.x) / zoomTransform.k;
    const y = (e.clientY - rect.top - zoomTransform.y) / zoomTransform.k;
    const point = projection.invert!([x, y]);
    if (!point) return;

    let targetFeatures: any[] = [];
    if (mode === 'country' && worldData) {
      const clicked = worldData.countries.features.find((f: any) => d3.geoContains(f, point));
      if (clicked) {
        targetFeatures = [clicked];
        if (clicked.properties.name === "China" || clicked.id === "156") {
          const taiwan = worldData.countries.features.find((f: any) => f.properties.name === "Taiwan" || f.id === "158");
          if (taiwan) targetFeatures.push(taiwan);
        }
      }
    } else if (mode === 'province' && chinaData) {
      const clicked = chinaData.provinces.features.find((f: any) => d3.geoContains(f, point));
      if (clicked) targetFeatures = [clicked];
    }

    if (targetFeatures.length > 0) {
      const allCells: string[] = [];
      targetFeatures.forEach(feat => {
        const bounds = d3.geoBounds(feat);
        const candidates = getGridRange(bounds[0][0] - 1, bounds[1][0] + 1, bounds[0][1] - 1, bounds[1][1] + 1);
        const intersecting = candidates.filter(id => {
          const c = parseBaseName(id);
          if (!c) return false;
          if (isMaxStrategy) {
            return [[(c.lonStart+c.lonEnd)/2, (c.latStart+c.latEnd)/2], [c.lonStart, c.latStart], [c.lonEnd, c.latStart], [c.lonEnd, c.latEnd], [c.lonStart, c.latEnd]]
                   .some(p => d3.geoContains(feat, p as any));
          }
          return d3.geoContains(feat, [(c.lonStart + c.lonEnd) / 2, (c.latStart + c.latEnd) / 2]);
        });
        allCells.push(...intersecting);
      });
      onBatchToggle([...new Set(allCells)], 'toggle');
    }
  };

  const getGridRange = (lonMin: number, lonMax: number, latMin: number, latMax: number) => {
    const ids: string[] = [];
    const startLon = Math.floor(lonMin / cellSize) * cellSize;
    const endLon = Math.ceil(lonMax / cellSize) * cellSize;
    const startLat = Math.floor(latMin / cellSize) * cellSize;
    const endLat = Math.ceil(latMax / cellSize) * cellSize;

    for (let lon = startLon; lon < endLon; lon += cellSize) {
      for (let lat = startLat; lat < endLat; lat += cellSize) {
        if (lon < -180 || lon >= 180 || lat < -90 || lat >= 90) continue;
        ids.push(generateBaseName(lon, lat + cellSize, lon + cellSize, lat, namingTemplate));
      }
    }
    return ids;
  };

  // Explicitly type the result of useMemo and use a type guard to avoid "unknown" errors
  const gridPaths = useMemo(() => {
    return Array.from(selectedBaseIds).map(id => {
      const cell = parseBaseName(id);
      if (!cell) return null;
      const poly: [number, number][] = [[cell.lonStart, cell.latStart], [cell.lonEnd, cell.latStart], [cell.lonEnd, cell.latEnd], [cell.lonStart, cell.latEnd], [cell.lonStart, cell.latStart]];
      const d = path({ type: "Feature", geometry: { type: "Polygon", coordinates: [poly] } } as any);
      return { id, d };
    }).filter((p): p is { id: string; d: string } => !!(p && p.d));
  }, [selectedBaseIds, path, cellSize]);

  // Explicitly type the grid line data array to avoid inference issues
  const gridLineData = useMemo(() => {
    const lines: any[] = [];
    for (let i = -180; i <= 180; i += cellSize) lines.push({ type: 'LineString', coordinates: [[i, -90], [i, 90]] });
    for (let i = -90; i <= 90; i += cellSize) lines.push({ type: 'LineString', coordinates: [[-180, i], [180, i]] });
    return lines;
  }, [cellSize]);

  return (
    <div ref={containerRef} className="w-full h-full relative no-select bg-black overflow-hidden"
         onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}>
      <svg ref={svgRef} width={dimensions.width} height={dimensions.height} className="block touch-none">
        <g transform={zoomTransform.toString()}>
          <path d={path({ type: 'Sphere' }) || ''} fill="#bae6fd" />
          {worldData && <path d={path(worldData.land) || ''} fill="#4b5563" />}
          
          <g stroke="rgba(255, 255, 255, 0.15)" strokeWidth={0.2 / zoomTransform.k} fill="none">
             {gridLineData.map((l, i) => <path key={i} d={path(l) || ''} />)}
          </g>

          {chinaData && <path d={path(chinaData.provinces) || ''} fill={mode === 'province' ? "rgba(34, 197, 94, 0.08)" : "none"} stroke="#64748b" strokeWidth={0.5 / zoomTransform.k} />}
          {worldData && <path d={path(worldData.borders) || ''} fill="none" stroke="#e2e8f0" strokeWidth={0.7 / zoomTransform.k} />}

          <g fill="rgba(16, 185, 129, 0.6)" stroke="#10b981" strokeWidth={1.2 / zoomTransform.k}>
            {gridPaths.map(p => <path key={p.id} d={p.d} className="pointer-events-none" />)}
          </g>
        </g>
        {selection && mode === 'free' && (
          <rect x={Math.min(selection.x1, selection.x2)} y={Math.min(selection.y1, selection.y2)}
                width={Math.abs(selection.x2 - selection.x1)} height={Math.abs(selection.y2 - selection.y1)}
                fill="rgba(16, 185, 129, 0.1)" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 4" />
        )}
      </svg>
    </div>
  );
};

export default Map;
