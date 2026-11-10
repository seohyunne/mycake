import { BOARD, dimensions, SCENE, shapePath } from './geometry';
import type { Shape } from './geometry';
import type { Stroke } from '../drawing/strokes';
import { renderCream } from '../drawing/cream-renderer';

export interface CakeState { shape: Shape; base: string; strokes: Stroke[] }
export function tint(hex: string, amount: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const channels = [value >> 16, (value >> 8) & 255, value & 255];
  return `rgb(${channels.map(channel => Math.round(amount >= 0 ? channel + (255 - channel) * amount : channel * (1 + amount))).join(',')})`;
}
function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
export function renderCake(ctx: CanvasRenderingContext2D, state: CakeState, photo = false): void {
  ctx.clearRect(0, 0, SCENE.width, SCENE.height);
  if (photo) {
    ctx.fillStyle = '#f7f1e8';
    ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  }
  // A flat square cake board, with a thin cut edge and no plate rim.
  const board = new Path2D();
  board.roundRect(-BOARD.halfSize, -BOARD.halfSize, BOARD.halfSize * 2, BOARD.halfSize * 2, BOARD.corner);
  const boardY = SCENE.cy + SCENE.cakeHeight;
  ctx.save();
  ctx.translate(SCENE.cx, boardY + 7);
  ctx.scale(1, SCENE.tilt);
  ctx.shadowColor = 'rgba(92, 68, 50, .12)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 15;
  ctx.fillStyle = '#dedbd4';
  ctx.fill(board);
  ctx.restore();
  ctx.save();
  ctx.translate(SCENE.cx, boardY);
  ctx.scale(1, SCENE.tilt);
  const boardColor = ctx.createLinearGradient(-300, -300, 300, 365);
  boardColor.addColorStop(0, '#ffffff');
  boardColor.addColorStop(0.75, '#fffefa');
  boardColor.addColorStop(1, '#f5f3ed');
  ctx.fillStyle = boardColor;
  ctx.fill(board);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke(board);
  ctx.restore();
  renderCream(ctx, state.strokes, state.shape, 'board');

  const path = shapePath(state.shape);
  ctx.save();
  ctx.translate(SCENE.cx, SCENE.cy + SCENE.cakeHeight);
  ctx.scale(1, SCENE.tilt);
  ctx.shadowColor = 'rgba(94, 62, 41, .17)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = tint(state.base, -0.06);
  ctx.fill(path);
  ctx.restore();
  for (let depth = SCENE.cakeHeight; depth >= 0; depth -= 1) {
    ctx.save();
    ctx.translate(SCENE.cx, SCENE.cy + depth);
    ctx.scale(1, SCENE.tilt);
    const side = ctx.createLinearGradient(-280, 0, 280, 130);
    side.addColorStop(0, tint(state.base, 0.03));
    side.addColorStop(0.48, tint(state.base, -0.035));
    side.addColorStop(1, tint(state.base, -0.09));
    ctx.fillStyle = side;
    ctx.fill(path);
    ctx.restore();
  }
  renderCream(ctx, state.strokes, state.shape, 'side');
  ctx.save();
  ctx.translate(SCENE.cx, SCENE.cy);
  ctx.scale(1, SCENE.tilt);
  const frosting = ctx.createLinearGradient(-180, -260, 180, 260);
  frosting.addColorStop(0, tint(state.base, 0.26));
  frosting.addColorStop(0.6, state.base);
  frosting.addColorStop(1, tint(state.base, -0.035));
  ctx.fillStyle = frosting;
  ctx.fill(path);
  ctx.strokeStyle = tint(state.base, 0.43);
  ctx.lineWidth = 3;
  ctx.stroke(path);
  ctx.clip(path);
  // A very quiet frosting texture, deterministic across preview and export.
  const { rx, ry } = dimensions(state.shape);
  for (let i = 0; i < 240; i++) {
    const x = Math.sin(i * 127.1 + 5) * rx;
    const y = Math.cos(i * 311.7) * ry;
    ellipse(ctx, x, y, 0.7 + (i % 3) * 0.3, 0.7, i % 2 ? '#ffffff16' : '#75513b08');
  }
  ctx.restore();
  renderCream(ctx, state.strokes, state.shape, 'top');
}
