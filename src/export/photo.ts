import { SCENE } from '../cake/geometry';
import { renderCake } from '../cake/renderer';
import type { CakeState } from '../cake/renderer';

export async function createPhoto(state: CakeState): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1600;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('사진을 만들 수 없어요. 브라우저를 확인해 주세요.');
  ctx.fillStyle = '#f7f1e8';
  ctx.fillRect(0, 0, 1600, 1600);
  const scene = document.createElement('canvas');
  scene.width = 1600;
  scene.height = Math.round(1600 * SCENE.height / SCENE.width);
  const sceneCtx = scene.getContext('2d')!;
  sceneCtx.scale(1.6, 1.6);
  renderCake(sceneCtx, state, true);
  ctx.drawImage(scene, 0, (1600 - scene.height) / 2);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('이미지 생성에 실패했어요. 다시 시도해 주세요.')), 'image/png'));
}
export function downloadPhoto(blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `little-cream-${new Date().toISOString().slice(0, 10)}.png`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
