import { describe, expect, it } from 'vitest';
import { BOARD, contains, dimensions, drawingSurface, fromDrawing, outline, SCENE, shapes, toScene, toSurface } from '../src/cake/geometry';
import { interpolate, sampleSurfaceSegment } from '../src/drawing/strokes';
import { attachToSurface, projectVector, surfaceFrame } from '../src/cake/surface';
import { brushFor, creamPalette, createToolState, selectTool, setToolColor } from '../src/drawing/tools';
import { creamSurfaceColor, mixWhite } from '../src/drawing/colors';

describe('angled cake surface', () => {
  for (const shape of shapes) {
    it(`maps screen coordinates back onto the ${shape.id} without distortion`, () => {
      for (const point of [{ x: 0, y: 0 }, { x: 0.65, y: -0.4 }, { x: -0.7, y: 0.5 }]) {
        const result = toSurface(toScene(point, shape.id), shape.id);
        expect(result.x).toBeCloseTo(point.x, 10);
        expect(result.y).toBeCloseTo(point.y, 10);
      }
    });
    it(`accepts the center and rejects the board around the ${shape.id}`, () => {
      expect(contains({ x: 0, y: 0 }, shape.id)).toBe(true);
      expect(contains({ x: 1.1, y: 0 }, shape.id)).toBe(false);
      expect(contains({ x: 0, y: 1.1 }, shape.id)).toBe(false);
    });
  }
  it('preserves the heart notch and the rounded rectangle corners', () => {
    expect(contains({ x: 0, y: -0.9 }, 'heart')).toBe(false);
    expect(contains({ x: 0.5, y: -0.75 }, 'heart')).toBe(true);
    expect(contains({ x: 0.99, y: 0.99 }, 'rectangle')).toBe(false);
    expect(contains({ x: 0.95, y: 0.95 }, 'rectangle')).toBe(true);
  });
  it('uses 4:3 rectangle geometry before perspective is applied', () => {
    const { rx, ry } = dimensions('rectangle');
    expect(rx / ry).toBeCloseTo(4 / 3);
  });
  it('rounds the heart tip and keeps its outline inside the normalized drawing surface', () => {
    const points = outline('heart');
    expect(points.every(point => Math.abs(point.x) <= 1.000001 && Math.abs(point.y) <= 1.000001)).toBe(true);
    expect(contains({ x: 0.12, y: 0.94 }, 'heart')).toBe(true);
    expect(contains({ x: 0, y: -0.75 }, 'heart')).toBe(false);
  });
  it('raises the cake to 2.5 times its original height', () => {
    expect(SCENE.cakeHeight).toBe(58 * 2.5);
  });
});
describe('cream extrusion', () => {
  it('fills fast pointer movement with a continuous, gradually widening stroke', () => {
    const start = { x: -0.5, y: 0, radius: 5 };
    const end = { x: 0.5, y: 0.6, radius: 17 };
    const points = interpolate(start, end, 250, 250);
    expect(points.at(-1)).toEqual(end);
    let previous = start;
    for (const point of points) {
      expect(Math.hypot((point.x - previous.x) * 250, (point.y - previous.y) * 250)).toBeLessThanOrEqual(2.001);
      expect(point.radius).toBeGreaterThanOrEqual(previous.radius);
      previous = point;
    }
  });
});
describe('decoration tools', () => {
  it('starts with a thick piping bag and switches to a thin decoration pen', () => {
    const state = createToolState();
    const piping = brushFor(state);
    expect(piping.radius).toBe(30);
    selectTool(state, 'deco');
    expect(brushFor(state).radius).toBe(3);
    selectTool(state, 'piping');
    expect(brushFor(state).radius).toBe(piping.radius);
  });
  it('remembers each tool color independently across repeated switches', () => {
    const state = createToolState();
    setToolColor(state, creamPalette[4].color);
    selectTool(state, 'deco');
    expect(brushFor(state).color).toBe(creamPalette[9].color);
    setToolColor(state, creamPalette[6].color);
    selectTool(state, 'piping');
    expect(brushFor(state).color).toBe(creamPalette[4].color);
    selectTool(state, 'deco');
    expect(brushFor(state).color).toBe(creamPalette[6].color);
  });
  it('keeps the whole stroke at the selected fixed width', () => {
    const state = createToolState();
    for (const tool of ['piping', 'deco'] as const) {
      selectTool(state, tool);
      const { radius } = brushFor(state);
      const points = interpolate({ x: -0.8, y: -0.5, radius }, { x: 0.8, y: 0.5, radius }, 250, 250);
      expect(points.length).toBeGreaterThan(100);
      expect(points.every(point => point.radius === radius)).toBe(true);
    }
  });
  it('does not share color state between fresh cakes', () => {
    const first = createToolState();
    setToolColor(first, creamPalette[2].color);
    expect(brushFor(createToolState()).color).toBe(creamPalette[0].color);
  });
});

describe('drawing across the whole cake and board', () => {
  for (const shape of shapes) {
    it(`allows the ${shape.id} top, front side, and exposed board`, () => {
      expect(drawingSurface({ x: SCENE.cx, y: SCENE.cy }, shape.id)).toBe('top');
      const frontEdge = SCENE.cy + shape.ry * SCENE.tilt;
      expect(drawingSurface({ x: SCENE.cx, y: frontEdge + SCENE.cakeHeight / 2 }, shape.id)).toBe('side');
      expect(drawingSurface({ x: SCENE.cx + 330, y: SCENE.cy + SCENE.cakeHeight }, shape.id)).toBe('board');
      expect(drawingSurface({ x: SCENE.cx, y: SCENE.cy + SCENE.cakeHeight + BOARD.halfSize * SCENE.tilt - 15 }, shape.id)).toBe('board');
    });
    it(`rejects the table outside the ${shape.id} cake and rounded board`, () => {
      expect(drawingSurface({ x: 50, y: 400 }, shape.id)).toBeNull();
      expect(drawingSurface({ x: SCENE.cx + BOARD.halfSize + 1, y: 410 }, shape.id)).toBeNull();
      expect(drawingSurface({ x: SCENE.cx - BOARD.halfSize, y: SCENE.cy + SCENE.cakeHeight - BOARD.halfSize * SCENE.tilt }, shape.id)).toBeNull();
    });
  }
  it('keeps continuous positions and thickness when crossing top, side, and board', () => {
    const points = sampleSurfaceSegment({ x: 500, y: 300 }, { x: 500, y: 630 }, 15, 'heart').filter(point => point !== null);
    const surfaces = new Set(points.map(point => drawingSurface(fromDrawing(point), 'heart')));
    expect(surfaces).toEqual(new Set(['top', 'side', 'board']));
    expect(points.every(point => point.radius === 15)).toBe(true);
    for (const point of points) {
      const scene = fromDrawing(point);
      expect(scene.x).toBeCloseTo(500, 8);
      expect(scene.y).toBeGreaterThanOrEqual(300);
      expect(scene.y).toBeLessThanOrEqual(630);
    }
  });
  it('turns the cream smoothly around the top edge', () => {
    const top = surfaceFrame({ surface: 'top', u: 0, v: 1 - 0.01 / 250 }, 'circle', 15);
    const side = surfaceFrame(attachToSurface({ x: 500, y: SCENE.cy + 250 * SCENE.tilt + 0.01 }, 'circle')!, 'circle', 15);
    expect(Math.hypot(top.normal.y - side.normal.y, top.normal.z - side.normal.z)).toBeLessThan(0.01);
    expect(Math.abs(projectVector(top.normal).y - projectVector(side.normal).y)).toBeLessThan(0.01);
  });
});

describe('milky pastel cream material', () => {
  const channels = (hex: string) => [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16));
  it('mixes white without changing the hue toward gray or brown', () => {
    expect(mixWhite('#e2d9ed', 0.35)).toBe('#ece6f3');
    expect(mixWhite('#000000', 1)).toBe('#ffffff');
    expect(mixWhite('#f5d5d7', 0)).toBe('#f5d5d7');
  });
  it('never darkens any palette color in the cream body or edge', () => {
    for (const { color } of creamPalette) {
      const selected = channels(color);
      for (const light of [0, 0.25, 0.5, 0.75, 1]) {
        const shade = creamSurfaceColor(color, light);
        channels(shade).forEach((channel, index) => expect(channel).toBeGreaterThanOrEqual(selected[index]));
      }
    }
  });
});
