
import { GridCell } from '../types';

/**
 * Formats a single coordinate based on common GIS conventions.
 */
const formatCoord = (val: number, type: 'lon' | 'lat'): string => {
  if (type === 'lon') {
    const dir = val >= 0 ? 'e' : 'w';
    return `${dir}${Math.abs(val).toString().padStart(3, '0')}`;
  } else {
    const dir = val >= 0 ? 'n' : 's';
    return `${dir}${Math.abs(val).toString().padStart(2, '0')}`;
  }
};

/**
 * Generates the name using a template.
 */
export function generateBaseName(
  lon1: number, 
  lat1: number, 
  lon2: number, 
  lat2: number, 
  template: string = '{W/E_lon1}_{S/N_lat1}_{W/E_lon2}_{S/N_lat2}'
): string {
  return template
    .replace('{W/E_lon1}', formatCoord(lon1, 'lon'))
    .replace('{S/N_lat1}', formatCoord(lat1, 'lat'))
    .replace('{W/E_lon2}', formatCoord(lon2, 'lon'))
    .replace('{S/N_lat2}', formatCoord(lat2, 'lat'))
    .replace('{lon1}', lon1.toString())
    .replace('{lat1}', lat1.toString())
    .replace('{lon2}', lon2.toString())
    .replace('{lat2}', lat2.toString());
}

/**
 * Parses coordinates from a string by trying to match numbers or direction-prefixed segments.
 * Now more robust to different separators.
 */
export function parseBaseName(str: string): GridCell | null {
  // Try to find 4 coordinate segments in the string
  // Matches e075, w120, n20, s05 OR raw numbers like 75, -120
  const coordRegex = /([we]-?\d{1,3}|[ns]-?\d{1,2}|-?\d{1,3})/gi;
  const matches = str.match(coordRegex);

  if (!matches || matches.length < 4) return null;

  const parseVal = (s: string) => {
    const clean = s.toLowerCase();
    const num = parseInt(clean.replace(/[wens]/g, ''), 10);
    if (clean.startsWith('w') || clean.startsWith('s')) return -num;
    return num;
  };

  const lon1 = parseVal(matches[0]);
  const lat1 = parseVal(matches[1]);
  const lon2 = parseVal(matches[2]);
  const lat2 = parseVal(matches[3]);

  return {
    id: str,
    lonStart: lon1,
    latStart: lat1,
    lonEnd: lon2,
    latEnd: lat2
  };
}

/**
 * Flexible extraction of potential coordinate strings from filenames.
 */
export function extractBaseName(str: string): string | null {
  // Simply strips extensions and tries to return the core name
  const name = str.split('.')[0];
  // Basic sanity check: should contain some numbers
  return /\d/.test(name) ? name : null;
}
