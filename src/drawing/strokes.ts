import { fromDrawing, SCENE, toDrawing } from '../cake/geometry';
import type { Point, Shape } from '../cake/geometry';
import { attachToSurface, mapSurfaceGesture } from '../cake/surface';
import type { SurfaceAttachment, SurfaceGesture } from '../cake/surface';
// Screen coordinates support input sampling; attachments anchor the actual cream.
export interface CreamPoint extends Point { radius: number; attachment?: SurfaceAttachment }
export interface Stroke { color: string; points: CreamPoint[] }
export function interpolate(from: CreamPoint, to: CreamPoint, rx: number, ry: number): CreamPoint[] {
  const length = Math.hypot((to.x - from.x) * rx, (to.y - from.y) * ry);
  const steps = Math.max(1, Math.ceil(length / 2));
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      radius: from.radius + (to.radius - from.radius) * t,
    };
  });
}
export function sampleSurfaceSegment(from: Point, to: Point, radius: number, shape: Shape, gesture?: SurfaceGesture): (CreamPoint | null)[] {
  return interpolate({ ...toDrawing(from), radius }, { ...toDrawing(to), radius }, SCENE.width, SCENE.height).map(point => {
    if (gesture) {
      const mapped = mapSurfaceGesture(gesture, fromDrawing(point), shape);
      return mapped ? { ...toDrawing(mapped.scene), radius, attachment: mapped.attachment } : null;
    }
    const attachment = attachToSurface(fromDrawing(point), shape);
    return attachment ? { ...point, attachment } : null;
  });
}
