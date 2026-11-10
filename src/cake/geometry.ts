export type Shape = 'heart' | 'rectangle' | 'circle' | 'oval' | 'square';
export interface Point { x: number; y: number }
export const SCENE = { width: 1000, height: 740, cx: 500, cy: 265, tilt: 0.7, cakeHeight: 145 };
export const BOARD = { halfSize: 365, corner: 10 };
export type DrawingSurface = 'top' | 'side' | 'board';
export const shapes: { id: Shape; label: string; rx: number; ry: number }[] = [
  { id: 'heart', label: '하트', rx: 255, ry: 246 },
  { id: 'rectangle', label: '직사각형', rx: 290, ry: 217.5 },
  { id: 'circle', label: '원', rx: 250, ry: 250 },
  { id: 'oval', label: '타원', rx: 295, ry: 210 },
  { id: 'square', label: '정사각형', rx: 240, ry: 240 },
];
export function dimensions(shape: Shape) {
  return shapes.find(item => item.id === shape)!;
}
export function toSurface(point: Point, shape: Shape): Point {
  const { rx, ry } = dimensions(shape);
  return { x: (point.x - SCENE.cx) / rx, y: (point.y - SCENE.cy) / (ry * SCENE.tilt) };
}
export function toScene(point: Point, shape: Shape): Point {
  const { rx, ry } = dimensions(shape);
  return { x: SCENE.cx + point.x * rx, y: SCENE.cy + point.y * ry * SCENE.tilt };
}
export function outline(shape: Shape): Point[] {
  if (shape === 'heart') {
    // Rounded lobes, a shallow notch, and a softened tip, like a baked heart tin.
    // Visual reference: https://www.gardnerscakes.co.uk/products/piped-heart
    const segments = [
      [0.10, -0.63, 0.15, -0.87, 0.33, -0.96],
      [0.62, -1.10, 0.95, -0.90, 1, -0.55],
      [1.09, -0.04, 0.66, 0.54, 0.20, 0.91],
      [0.10, 0.99, 0.055, 1, 0, 1],
      [-0.055, 1, -0.10, 0.99, -0.20, 0.91],
      [-0.66, 0.54, -1.09, -0.04, -1, -0.55],
      [-0.95, -0.90, -0.62, -1.10, -0.33, -0.96],
      [-0.15, -0.87, -0.10, -0.63, 0, -0.63],
    ];
    const points: Point[] = [];
    let start = { x: 0, y: -0.63 };
    for (const [x1, y1, x2, y2, x3, y3] of segments) {
      for (let i = 0; i < 24; i++) {
        const t = i / 24;
        const u = 1 - t;
        points.push({
          x: u ** 3 * start.x + 3 * u ** 2 * t * x1 + 3 * u * t ** 2 * x2 + t ** 3 * x3,
          y: u ** 3 * start.y + 3 * u ** 2 * t * y1 + 3 * u * t ** 2 * y2 + t ** 3 * y3,
        });
      }
      start = { x: x3, y: y3 };
    }
    const maxX = Math.max(...points.map(point => Math.abs(point.x)));
    const minY = Math.min(...points.map(point => point.y));
    return points.map(point => ({ x: point.x / maxX, y: ((point.y - minY) / (1 - minY)) * 2 - 1 }));
  }
  if (shape === 'circle' || shape === 'oval') {
    return Array.from({ length: 150 }, (_, i) => ({ x: Math.cos(i / 150 * Math.PI * 2), y: Math.sin(i / 150 * Math.PI * 2) }));
  }
  const points: Point[] = [];
  const radius = 0.13;
  for (const [cx, cy, angle] of [[1 - radius, 1 - radius, 0], [-1 + radius, 1 - radius, Math.PI / 2], [-1 + radius, -1 + radius, Math.PI], [1 - radius, -1 + radius, Math.PI * 1.5]]) {
    for (let i = 0; i <= 12; i++) {
      const t = angle + i / 12 * Math.PI / 2;
      points.push({ x: cx + Math.cos(t) * radius, y: cy + Math.sin(t) * radius });
    }
  }
  return points;
}
const outlines = new Map(shapes.map(shape => [shape.id, outline(shape.id)]));
export function contains(point: Point, shape: Shape): boolean {
  const polygon = outlines.get(shape)!;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (((a.y > point.y) !== (b.y > point.y)) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
export function toDrawing(point: Point): Point {
  return { x: point.x / SCENE.width, y: point.y / SCENE.height };
}
export function fromDrawing(point: Point): Point {
  return { x: point.x * SCENE.width, y: point.y * SCENE.height };
}
export function drawingSurface(point: Point, shape: Shape): DrawingSurface | null {
  if (contains(toSurface(point, shape), shape)) return 'top';

  // Intersect the outline with a vertical line to find the visible extrusion.
  // This matches the cake renderer, including the rounded heart's central notch.
  const { rx, ry } = dimensions(shape);
  const x = (point.x - SCENE.cx) / rx;
  const polygon = outlines.get(shape)!;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j];
    const b = polygon[i];
    if ((a.x <= x && b.x > x) || (b.x <= x && a.x > x)) {
      const y = a.y + (x - a.x) / (b.x - a.x) * (b.y - a.y);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  if (point.y >= SCENE.cy + minY * ry * SCENE.tilt && point.y <= SCENE.cy + maxY * ry * SCENE.tilt + SCENE.cakeHeight) return 'side';

  const boardX = Math.abs(point.x - SCENE.cx);
  const boardY = Math.abs((point.y - SCENE.cy - SCENE.cakeHeight) / SCENE.tilt);
  const dx = Math.max(0, boardX - BOARD.halfSize + BOARD.corner);
  const dy = Math.max(0, boardY - BOARD.halfSize + BOARD.corner);
  if (dx * dx + dy * dy <= BOARD.corner ** 2) return 'board';
  return null;
}
export function shapePath(shape: Shape): Path2D {
  const path = new Path2D();
  const { rx, ry } = dimensions(shape);
  outlines.get(shape)!.forEach((point, index) => {
    if (index === 0) path.moveTo(point.x * rx, point.y * ry);
    else path.lineTo(point.x * rx, point.y * ry);
  });
  path.closePath();
  return path;
}
