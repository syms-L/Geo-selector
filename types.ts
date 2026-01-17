
export interface GridCell {
  id: string; // The generated filename or base name
  lonStart: number;
  latStart: number;
  lonEnd: number;
  latEnd: number;
}

export interface SelectionBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface GridSettings {
  cellSize: number;
  namingTemplate: string; // e.g., "{lon1}_{lat1}_{lon2}_{lat2}"
}
