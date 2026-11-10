import { BOARD, contains, dimensions, drawingSurface, outline, SCENE, toSurface } from './geometry';
import type { DrawingSurface, Point, Shape } from './geometry';

export interface Vector3 { x: number; y: number; z: number }
export interface SurfaceAttachment { surface: DrawingSurface; u: number; v: number }
export interface SurfaceFrame {
  position: Vector3;
  normal: Vector3;
  tangent: Vector3;
  bitangent: Vector3;
}
export interface SurfaceGesture { origin: Point; attachment: SurfaceAttachment }
export interface SurfaceContact { scene: Point; attachment: SurfaceAttachment }
export const CAMERA = { vertical: Math.sqrt(1 - SCENE.tilt ** 2) };
export const CAKE_WORLD_HEIGHT = SCENE.cakeHeight / CAMERA.vertical;
const EPSILON = 0.00001;

export function normalize(vector: Vector3): Vector3 {
  const length = Math.hypot(vector.x, vector.y, vector.z) || 1;
  return { x: vector.x / length, y: vector.y / length, z: vector.z / length };
}
function cross(a: Vector3, b: Vector3): Vector3 {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
export function projectVector(vector: Vector3): Point {
  return { x: vector.x, y: vector.y * SCENE.tilt - vector.z * CAMERA.vertical };
}
export function projectWorld(position: Vector3): Point {
  const projected = projectVector(position);
  return { x: SCENE.cx + projected.x, y: SCENE.cy + SCENE.cakeHeight + projected.y };
}
interface Edge { a: Point; b: Point; start: number; length: number; normal: Vector3 }
interface Boundary { edges: Edge[]; length: number }
const boundaries = new Map<Shape, Boundary>();
function boundary(shape: Shape): Boundary {
  const existing = boundaries.get(shape);
  if (existing) return existing;
  const { rx, ry } = dimensions(shape);
  const points = outline(shape).map(point => ({ x: point.x * rx, y: point.y * ry }));
  let length = 0;
  const edges = points.map((a, index) => {
    const b = points[(index + 1) % points.length];
    const edgeLength = Math.hypot(b.x - a.x, b.y - a.y);
    const edge = { a, b, start: length, length: edgeLength, normal: normalize({ x: b.y - a.y, y: a.x - b.x, z: 0 }) };
    length += edgeLength;
    return edge;
  });
  const result = { edges, length };
  boundaries.set(shape, result);
  return result;
}
function edgeAt(u: number, shape: Shape) {
  const data = boundary(shape);
  const distance = ((u % 1) + 1) % 1 * data.length;
  const index = data.edges.findIndex(edge => distance <= edge.start + edge.length + EPSILON);
  const edge = data.edges[Math.max(0, index)];
  const t = Math.min(1, Math.max(0, (distance - edge.start) / (edge.length || 1)));
  // Blend adjacent polygon normals; smooth shapes must not look faceted.
  const previous = data.edges[(Math.max(0, index) - 1 + data.edges.length) % data.edges.length];
  const next = data.edges[(Math.max(0, index) + 1) % data.edges.length];
  const before = normalize({ x: previous.normal.x + edge.normal.x, y: previous.normal.y + edge.normal.y, z: 0 });
  const after = normalize({ x: next.normal.x + edge.normal.x, y: next.normal.y + edge.normal.y, z: 0 });
  const normal = normalize({ x: before.x * (1 - t) + after.x * t, y: before.y * (1 - t) + after.y * t, z: 0 });
  return { position: { x: edge.a.x + (edge.b.x - edge.a.x) * t, y: edge.a.y + (edge.b.y - edge.a.y) * t }, normal };
}
function nearestBoundary(position: Point, shape: Shape) {
  const data = boundary(shape);
  let distance = Infinity;
  let u = 0;
  for (const edge of data.edges) {
    const dx = edge.b.x - edge.a.x;
    const dy = edge.b.y - edge.a.y;
    const t = Math.max(0, Math.min(1, ((position.x - edge.a.x) * dx + (position.y - edge.a.y) * dy) / (edge.length ** 2 || 1)));
    const candidate = Math.hypot(position.x - edge.a.x - t * dx, position.y - edge.a.y - t * dy);
    if (candidate < distance) {
      distance = candidate;
      u = (edge.start + t * edge.length) / data.length;
    }
  }
  return { distance, ...edgeAt(u, shape) };
}
export function attachToSurface(point: Point, shape: Shape): SurfaceAttachment | null {
  const surface = drawingSurface(point, shape);
  if (!surface) return null;
  if (surface === 'top') {
    const local = toSurface(point, shape);
    return { surface, u: local.x, v: local.y };
  }
  if (surface === 'board') {
    return { surface, u: (point.x - SCENE.cx) / BOARD.halfSize, v: (point.y - SCENE.cy - SCENE.cakeHeight) / (BOARD.halfSize * SCENE.tilt) };
  }
  const data = boundary(shape);
  const x = point.x - SCENE.cx;
  let frontY = -Infinity;
  let u = 0;
  for (const edge of data.edges) {
    if ((edge.a.x <= x && edge.b.x > x) || (edge.b.x <= x && edge.a.x > x)) {
      const t = (x - edge.a.x) / (edge.b.x - edge.a.x);
      const y = edge.a.y + t * (edge.b.y - edge.a.y);
      if (y > frontY) {
        frontY = y;
        u = (edge.start + t * edge.length) / data.length;
      }
    }
  }
  if (!Number.isFinite(frontY)) return null;
  const height = (SCENE.cy + SCENE.cakeHeight + frontY * SCENE.tilt - point.y) / CAMERA.vertical;
  return { surface, u, v: Math.max(0, Math.min(1, height / CAKE_WORLD_HEIGHT)) };
}
export function createSurfaceGesture(origin: Point, shape: Shape): SurfaceGesture | null {
  const attachment = attachToSurface(origin, shape);
  return attachment ? { origin, attachment } : null;
}
export function mapSurfaceGesture(gesture: SurfaceGesture, input: Point, shape: Shape): SurfaceContact | null {
  if (gesture.attachment.surface !== 'side') {
    const attachment = attachToSurface(input, shape);
    return attachment ? { scene: input, attachment } : null;
  }
  // Side gestures are written in an unfolded surface, then wrapped around the
  // perimeter. A horizontal gesture therefore follows the cake's curved rim.
  const anchor = surfaceFrame(gesture.attachment, shape);
  const horizontal = Math.min(-0.25, anchor.tangent.x);
  const u = gesture.attachment.u + (input.x - gesture.origin.x) / (horizontal * boundary(shape).length);
  const height = anchor.position.z - (input.y - gesture.origin.y) / CAMERA.vertical;
  const edge = edgeAt(u, shape);
  if (edge.normal.y < 0.04) return null;
  let attachment: SurfaceAttachment;
  let position: Vector3;
  if (height >= 0 && height <= CAKE_WORLD_HEIGHT) {
    attachment = { surface: 'side', u: ((u % 1) + 1) % 1, v: height / CAKE_WORLD_HEIGHT };
    position = { ...edge.position, z: height };
  } else {
    const distance = (height > CAKE_WORLD_HEIGHT ? -(height - CAKE_WORLD_HEIGHT) : -height) * CAMERA.vertical / (SCENE.tilt * Math.max(0.25, edge.normal.y));
    position = { x: edge.position.x + edge.normal.x * distance, y: edge.position.y + edge.normal.y * distance, z: height > CAKE_WORLD_HEIGHT ? CAKE_WORLD_HEIGHT : 0 };
    const { rx, ry } = dimensions(shape);
    attachment = height > CAKE_WORLD_HEIGHT
      ? { surface: 'top', u: position.x / rx, v: position.y / ry }
      : { surface: 'board', u: position.x / BOARD.halfSize, v: position.y / BOARD.halfSize };
  }
  const scene = projectWorld(position);
  if (drawingSurface(scene, shape) !== attachment.surface) return null;
  return { scene, attachment };
}
export function surfaceFrame(attachment: SurfaceAttachment, shape: Shape, radius = 0): SurfaceFrame {
  const { surface, u, v } = attachment;
  const { rx, ry } = dimensions(shape);
  let position: Vector3;
  let normal: Vector3 = { x: 0, y: 0, z: 1 };
  let tangent: Vector3 = { x: 1, y: 0, z: 0 };
  if (surface === 'side') {
    const edge = edgeAt(u, shape);
    position = { ...edge.position, z: v * CAKE_WORLD_HEIGHT };
    normal = edge.normal;
    tangent = { x: -normal.y, y: normal.x, z: 0 };
    // A small shared bevel turns the cream around the top and bottom edges.
    const edgeDistance = Math.min(position.z, CAKE_WORLD_HEIGHT - position.z);
    const bevel = radius > 0 ? 0.5 * Math.max(0, 1 - edgeDistance / (radius * 1.2)) : 0;
    normal = normalize({ x: normal.x * (1 - bevel), y: normal.y * (1 - bevel), z: bevel });
  } else {
    position = surface === 'top' ? { x: u * rx, y: v * ry, z: CAKE_WORLD_HEIGHT } : { x: u * BOARD.halfSize, y: v * BOARD.halfSize, z: 0 };
    if (radius > 0) {
      const edge = nearestBoundary(position, shape);
      const bevel = 0.5 * Math.max(0, 1 - edge.distance / (radius * 1.2));
      // Only the exposed board beside the foot of the cake shares that bevel.
      const onCake = contains({ x: position.x / rx, y: position.y / ry }, shape);
      if (surface === 'top' || !onCake) {
        normal = normalize({ x: edge.normal.x * bevel, y: edge.normal.y * bevel, z: 1 - bevel });
      }
    }
    tangent = normalize({ x: normal.z, y: 0, z: -normal.x });
  }
  const bitangent = normalize(cross(normal, tangent));
  return { position, normal, tangent, bitangent };
}
