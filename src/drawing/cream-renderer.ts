import { creamSurfaceColor } from './colors';
import { CAMERA, projectVector, projectWorld, surfaceFrame } from '../cake/surface';
import type { SurfaceFrame, Vector3 } from '../cake/surface';
import { SCENE } from '../cake/geometry';
import type { DrawingSurface, Point, Shape } from '../cake/geometry';
import type { CreamPoint, Stroke } from './strokes';

const TILE_SIZE = 128;
const TILE_SCALE = 40;
const TILE_WORLD_SIZE = TILE_SIZE / TILE_SCALE;
const MAX_BRUSHES = 192;
const brushes = new Map<string, HTMLCanvasElement>();
const frames = new WeakMap<CreamPoint, { shape: Shape; frame: SurfaceFrame; center: Point }>();
const light = { x: -0.45, y: -0.3, z: 0.84 };

function combine(frame: SurfaceFrame, u: number, v: number, height: number): Vector3 {
  return {
    x: frame.tangent.x * u + frame.bitangent.x * v + frame.normal.x * height,
    y: frame.tangent.y * u + frame.bitangent.y * v + frame.normal.y * height,
    z: frame.tangent.z * u + frame.bitangent.z * v + frame.normal.z * height,
  };
}
interface Vertex { screen: Point; depth: number; brightness: number; facing: number }
function vertex(frame: SurfaceFrame, radius: number, angle: number): Vertex {
  const u = Math.cos(angle) * radius;
  const v = Math.sin(angle) * radius;
  const height = Math.sqrt(Math.max(0, 1 - radius * radius));
  const position = combine(frame, u, v, height * 0.45);
  const normal = combine(frame, u, v, height / 0.45);
  const length = Math.hypot(normal.x, normal.y, normal.z) || 1;
  const brightness = Math.max(0, (normal.x * light.x + normal.y * light.y + normal.z * light.z) / length);
  return {
    screen: projectVector(position),
    depth: position.y * CAMERA.vertical + position.z * SCENE.tilt,
    brightness,
    facing: (normal.y * CAMERA.vertical + normal.z * SCENE.tilt) / length,
  };
}
function brushImage(frame: SurfaceFrame, color: string): HTMLCanvasElement {
  const key = [color, ...[frame.normal, frame.tangent, frame.bitangent].flatMap(vector => [vector.x, vector.y, vector.z].map(value => Math.round(value * 20)))].join(':');
  const cached = brushes.get(key);
  if (cached) {
    brushes.delete(key);
    brushes.set(key, cached);
    return cached;
  }
  const image = document.createElement('canvas');
  image.width = TILE_SIZE;
  image.height = TILE_SIZE;
  const ctx = image.getContext('2d')!;
  ctx.translate(TILE_SIZE / 2, TILE_SIZE / 2);
  ctx.scale(TILE_SCALE, TILE_SCALE);
  const triangles: Vertex[][] = [];
  const segments = 24;
  const rings = 6;
  for (let ring = 0; ring < rings; ring++) {
    // Angular rings preserve the rounded silhouette at the contact edge.
    const inner = Math.sin(ring / rings * Math.PI / 2);
    const outer = Math.sin((ring + 1) / rings * Math.PI / 2);
    for (let segment = 0; segment < segments; segment++) {
      const a = segment / segments * Math.PI * 2;
      const b = (segment + 1) / segments * Math.PI * 2;
      const p = vertex(frame, inner, a);
      const q = vertex(frame, outer, a);
      const r = vertex(frame, outer, b);
      const s = vertex(frame, inner, b);
      triangles.push([p, q, r]);
      if (ring > 0) triangles.push([p, r, s]);
    }
  }
  triangles.sort((a, b) => a.reduce((sum, v) => sum + v.depth, 0) - b.reduce((sum, v) => sum + v.depth, 0));
  for (const triangle of triangles) {
    if (triangle.reduce((sum, v) => sum + v.facing, 0) < -0.06) continue;
    const brightness = triangle.reduce((sum, v) => sum + v.brightness, 0) / 3;
    ctx.fillStyle = creamSurfaceColor(color, brightness);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 0.012;
    ctx.beginPath();
    triangle.forEach((v, i) => i ? ctx.lineTo(v.screen.x, v.screen.y) : ctx.moveTo(v.screen.x, v.screen.y));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (brushes.size >= MAX_BRUSHES) brushes.delete(brushes.keys().next().value!);
  brushes.set(key, image);
  return image;
}
export function renderCream(ctx: CanvasRenderingContext2D, strokes: Stroke[], shape: Shape, surface: DrawingSurface): void {
  ctx.save();
  for (const stroke of strokes) {
    const points = stroke.points.filter(point => point.attachment?.surface === surface);
    if (!points.length) continue;
    const patches = points.map(point => {
      let cached = frames.get(point);
      if (!cached || cached.shape !== shape) {
        const frame = surfaceFrame(point.attachment!, shape, point.radius);
        cached = { shape, frame, center: projectWorld(frame.position) };
        frames.set(point, cached);
      }
      return { point, ...cached };
    });
    // Contact shadows sit in each surface's tangent plane, not on the screen.
    ctx.beginPath();
    for (const { point, frame, center } of patches) {
      for (let i = 0; i <= 12; i++) {
        const angle = i / 12 * Math.PI * 2;
        const offset = projectVector(combine(frame, Math.cos(angle) * (point.radius + 0.4), Math.sin(angle) * (point.radius + 0.4), 0));
        if (!i) ctx.moveTo(center.x + offset.x, center.y + offset.y);
        else ctx.lineTo(center.x + offset.x, center.y + offset.y);
      }
      ctx.closePath();
    }
    ctx.fillStyle = '#817c7409';
    ctx.fill();
    for (const { point, frame, center } of patches) {
      const size = point.radius * TILE_WORLD_SIZE;
      ctx.drawImage(brushImage(frame, stroke.color), center.x - size / 2, center.y - size / 2, size, size);
    }
  }
  ctx.restore();
}
