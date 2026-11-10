import { describe, expect, it } from 'vitest';
import { SCENE, shapes } from '../src/cake/geometry';
import { attachToSurface, createSurfaceGesture, mapSurfaceGesture, projectVector, projectWorld, surfaceFrame } from '../src/cake/surface';

describe('surface attachments', () => {
  for (const shape of shapes) {
    it(`reprojects ${shape.id} top, side, and board contacts to their exact input positions`, () => {
      for (const point of [
        { x: 500, y: 265 },
        { x: 500 + shape.rx * 0.45, y: SCENE.cy + shape.ry * SCENE.tilt + 80 },
        { x: 820, y: 600 },
      ]) {
        const attachment = attachToSurface(point, shape.id);
        expect(attachment).not.toBeNull();
        const frame = surfaceFrame(attachment!, shape.id);
        const projected = projectWorld(frame.position);
        expect(projected.x).toBeCloseTo(point.x, 6);
        expect(projected.y).toBeCloseTo(point.y, 6);
        const dot = (a: typeof frame.normal, b: typeof frame.normal) => a.x * b.x + a.y * b.y + a.z * b.z;
        expect(dot(frame.normal, frame.tangent)).toBeCloseTo(0, 6);
        expect(dot(frame.normal, frame.bitangent)).toBeCloseTo(0, 6);
        expect(dot(frame.tangent, frame.bitangent)).toBeCloseTo(0, 6);
      }
    });
  }
  it('compresses and shears cream near curved side edges instead of using a fixed ellipse', () => {
    const frameAt = (x: number) => surfaceFrame(attachToSurface({ x, y: 510 }, 'circle')!, 'circle');
    const front = projectVector(frameAt(500).tangent);
    const left = projectVector(frameAt(325).tangent);
    const right = projectVector(frameAt(675).tangent);
    expect(Math.abs(left.x)).toBeLessThan(Math.abs(front.x) * 0.8);
    expect(Math.abs(right.x)).toBeLessThan(Math.abs(front.x) * 0.8);
    expect(left.y * right.y).toBeLessThan(0);
    expect(Math.abs(left.y)).toBeGreaterThan(0.3);
  });
});

describe('writing around the side', () => {
  const origin = { x: 500, y: SCENE.cy + 250 * SCENE.tilt + SCENE.cakeHeight / 2 };
  it('wraps a horizontal writing gesture into a constant-height curved baseline', () => {
    const gesture = createSurfaceGesture(origin, 'circle')!;
    const center = mapSurfaceGesture(gesture, origin, 'circle')!;
    const left = mapSurfaceGesture(gesture, { x: origin.x - 80, y: origin.y }, 'circle')!;
    const right = mapSurfaceGesture(gesture, { x: origin.x + 80, y: origin.y }, 'circle')!;
    const anchorHeight = surfaceFrame(center.attachment, 'circle').position.z;
    for (const contact of [center, left, right]) {
      expect(contact.attachment.surface).toBe('side');
      expect(surfaceFrame(contact.attachment, 'circle').position.z).toBeCloseTo(anchorHeight, 6);
    }
    expect(left.scene.y).toBeLessThan(center.scene.y - 5);
    expect(right.scene.y).toBeLessThan(center.scene.y - 5);
    expect(left.scene.y).toBeCloseTo(right.scene.y, 3);
  });
  it('continues from the side onto the top or board without a position jump', () => {
    const gesture = createSurfaceGesture(origin, 'circle')!;
    for (const boundary of [-SCENE.cakeHeight / 2, SCENE.cakeHeight / 2]) {
      const before = mapSurfaceGesture(gesture, { x: 500, y: origin.y + boundary - 0.01 }, 'circle')!;
      const after = mapSurfaceGesture(gesture, { x: 500, y: origin.y + boundary + 0.01 }, 'circle')!;
      expect(Math.hypot(before.scene.x - after.scene.x, before.scene.y - after.scene.y)).toBeLessThan(0.03);
    }
    expect(mapSurfaceGesture(gesture, { x: 500, y: origin.y - 120 }, 'circle')!.attachment.surface).toBe('top');
    expect(mapSurfaceGesture(gesture, { x: 500, y: origin.y + 120 }, 'circle')!.attachment.surface).toBe('board');
  });
  it('does not let a wrapped stroke appear through the back of the cake', () => {
    const gesture = createSurfaceGesture(origin, 'circle')!;
    expect(mapSurfaceGesture(gesture, { x: origin.x + 500, y: origin.y }, 'circle')).toBeNull();
  });
});
