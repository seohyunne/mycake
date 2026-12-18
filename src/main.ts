import './styles.css';
import { drawingSurface, SCENE, shapes } from './cake/geometry';
import { attachToSurface, createSurfaceGesture, mapSurfaceGesture, projectVector, projectWorld, surfaceFrame } from './cake/surface';
import type { SurfaceGesture } from './cake/surface';
import type { Point, Shape } from './cake/geometry';
import { renderCake } from './cake/renderer';
import type { CakeState } from './cake/renderer';
import { sampleSurfaceSegment } from './drawing/strokes';
import type { Stroke } from './drawing/strokes';
import { brushFor, creamPalette, createToolState, palette, selectTool, setToolColor, tools } from './drawing/tools';
import type { ToolId } from './drawing/tools';
import { toolArt } from './drawing/tool-art';
import { createPhoto, downloadPhoto } from './export/photo';

const icons = {
  heart: '<path d="M12 6C8 1 1 5 3 11c1 4 6 8 9 10 3-2 8-6 9-10 2-6-5-10-9-5Z"/>',
  rectangle: '<rect x="2" y="5" width="20" height="15" rx="2"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  oval: '<ellipse cx="12" cy="12" rx="10" ry="7"/>',
  square: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3h.01"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  share: '<path d="M12 16V3m-4 4 4-4 4 4M5 11H3v10h18V11h-2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
function icon(name: keyof typeof icons): string {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
const state: CakeState = { shape: 'heart', base: palette[2].color, strokes: [] };
const toolState = createToolState();

function swatches(kind: 'base' | 'pen'): string {
  return (kind === 'base' ? palette : creamPalette).map(item => `<button class="swatch" data-${kind}="${item.color}" style="--swatch:${item.color}" aria-label="${kind === 'base' ? '바탕색' : '짤주머니 색상'} ${item.name}" title="${item.name}" aria-pressed="${item.color === (kind === 'base' ? state.base : brushFor(toolState).color)}">${icon('check')}</button>`).join('');
}

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <header class="site-header">
    <a class="brand" href="./" aria-label="Little Cream 홈"><img src="${import.meta.env.BASE_URL}favicon.svg" width="37" height="37" alt=""/><span>little cream<span class="brand-dot">.</span></span></a>
    <span class="header-note">레터링 케이크 메이커</span>
    <button class="help-button" id="help">${icon('help')}<span>사용 방법</span></button>
  </header>
  <main>
    <section class="intro" aria-labelledby="page-title"><h1 id="page-title">나만의 레터링 케이크</h1></section>
    <div class="studio">
      <section class="workbench" aria-label="케이크 작업대">
        <div class="bench-top"><span class="bench-label"><span class="live-dot"></span> 케이크</span><span class="bench-note">마우스 · 터치 지원</span></div>
        <div class="canvas-wrap" id="canvas-wrap">
          <canvas id="cake-canvas" width="1000" height="740" aria-label="케이크 그리기 영역" aria-describedby="draw-hint"></canvas>
          <div class="tool-cursor" id="tool-cursor" hidden style="--cream:${brushFor(toolState).color}">${toolArt(toolState.active)}</div>
        </div>
        <div class="bench-bottom"><p id="draw-hint">윗면 · 옆면 · 케이크 판에 그릴 수 있습니다.</p><span class="brush-note" id="brush-note">짤주머니 · 굵은 크림</span></div>
      </section>
      <aside class="toolbox" aria-label="케이크 꾸미기 도구">
        <section class="tool-section shapes-section">
          <div class="section-title"><span class="step">01</span><h2>케이크 모양</h2></div>
          <div class="shape-options" role="group" aria-label="케이크 모양">${shapes.map(shape => `<button class="shape-option" data-shape="${shape.id}" aria-pressed="${state.shape === shape.id}" aria-label="${shape.label}${shape.id === 'rectangle' ? ' 4:3' : ''}">${icon(shape.id)}<span>${shape.label}</span></button>`).join('')}</div>
        </section>
        <section class="tool-section base-section">
          <div class="section-title"><span class="step">02</span><h2>바탕색</h2><span class="color-name" id="base-name">딸기 핑크</span></div>
          <div class="palette" role="group" aria-label="케이크 바탕색">${swatches('base')}</div>
        </section>
        <section class="tool-section cream-section">
          <div class="section-title"><span class="step">03</span><h2>꾸미기 도구</h2></div>
          <div class="tool-options" role="group" aria-label="꾸미기 도구 선택">${tools.map(tool => `<button class="tool-option" data-tool="${tool.id}" aria-label="${tool.name}" title="${tool.name} · ${tool.description}" aria-pressed="${tool.id === toolState.active}" style="--cream:${toolState.colors[tool.id]}"><span class="tool-selected">${icon('check')}</span>${toolArt(tool.id)}<span class="tool-color" aria-hidden="true"></span></button>`).join('')}</div>
          <div class="active-tool"><span id="active-tool-name">짤주머니</span><span id="tool-description">굵은 크림</span></div>
          <div class="section-title palette-title"><h3>도구 색상</h3><span class="color-name" id="pen-name">밀크 화이트</span></div>
          <div class="palette" id="tool-palette" role="group" aria-label="짤주머니 색상">${swatches('pen')}</div>
        </section>
        <div class="tool-actions"><button id="finish" class="button primary">완성 ${icon('arrow')}</button><button id="reset" class="reset-button">${icon('reset')} 크림 초기화</button></div>
      </aside>
    </div>
  </main>
  <footer><span>little cream studio</span><span>PNG · 1600 × 1600</span></footer>
  <dialog id="confirm-dialog" class="small-dialog">
    <button class="dialog-close" data-close="confirm-dialog" aria-label="닫기">${icon('close')}</button><span class="dialog-symbol">${icon('reset')}</span>
    <h2 id="confirm-title"></h2><p id="confirm-text"></p>
    <div class="dialog-actions"><button class="button secondary" data-close="confirm-dialog">취소</button><button id="confirm-action" class="button primary">확인</button></div>
  </dialog>
  <dialog id="help-dialog" class="small-dialog help-dialog">
    <button class="dialog-close" data-close="help-dialog" aria-label="닫기">${icon('close')}</button><span class="dialog-symbol">${icon('help')}</span>
    <h2>사용 방법</h2><ol>
      <li><b>모양과 바탕색 선택</b><span>케이크 모양과 색을 선택하세요.</span></li>
      <li><b>꾸미기 도구 선택</b><span>짤주머니는 굵은 크림, 데코펜은 가는 글씨와 그림에 사용합니다. 두 도구의 색은 각각 유지됩니다.</span></li>
      <li><b>그리기</b><span>윗면, 옆면, 케이크 판 위를 누른 채 움직이세요. 옆면에서는 선이 케이크 둘레를 따라 휘어집니다. 오래 눌러도 도구 굵기는 바뀌지 않습니다.</span></li>
      <li><b>사진 저장</b><span>완성 버튼을 눌러 PNG를 저장하거나 공유하세요.</span></li>
    </ol><p class="help-footnote">지우개와 실행 취소는 없습니다.<br/>크림 초기화로 그린 내용을 모두 지울 수 있습니다.</p>
    <button class="button primary" data-close="help-dialog">닫기</button>
  </dialog>
  <dialog id="photo-dialog" class="photo-dialog">
    <button class="dialog-close" data-close="photo-dialog" aria-label="꾸미기로 돌아가기">${icon('close')}</button>
    <h2>완성한 케이크</h2><div class="photo-frame"><img id="photo" alt="완성된 레터링 케이크 사진"/></div>
    <div class="photo-buttons"><button id="save" class="button primary">${icon('download')} PNG 저장</button><button id="share" class="button secondary" hidden>${icon('share')} 공유</button></div>
    <button class="text-button" data-close="photo-dialog">계속 꾸미기</button><button id="new-cake" class="text-button">새 케이크 ${icon('arrow')}</button>
    <p class="save-hint">저장이 안 되면 사진을 길게 눌러 저장하세요.</p>
  </dialog>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>
`;

function $<T extends HTMLElement = HTMLElement>(selector: string): T {
  return document.querySelector<T>(selector)!;
}
const canvas = $<HTMLCanvasElement>('#cake-canvas');
const ctx = canvas.getContext('2d')!;
const cursor = $('#tool-cursor');
let dirty = true;
let activePointer: number | null = null;
let pointerPosition: Point | null = null;
let activeStroke: Stroke | null = null;
let drawingBrush: ReturnType<typeof brushFor> | null = null;
let drawingGesture: SurfaceGesture | null = null;
let lastInputPosition: Point | null = null;
let animation = 0;
let photoBlob: Blob | null = null;
let photoUrl: string | null = null;
let confirmAction: (() => void) | null = null;
let toastTimer = 0;

function toast(message: string) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => $('#toast').classList.remove('visible'), 3600);
}
function invalidate() {
  dirty = true;
  if (!animation) animation = requestAnimationFrame(frame);
}
function fitCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(canvas.getBoundingClientRect().width * ratio));
  canvas.width = width;
  canvas.height = Math.round(width * SCENE.height / SCENE.width);
  invalidate();
}
function frame() {
  animation = 0;
  if (!dirty) return;
  ctx.setTransform(canvas.width / SCENE.width, 0, 0, canvas.height / SCENE.height, 0, 0);
  renderCake(ctx, state);
  dirty = false;
}
function eventPosition(event: PointerEvent): Point {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) / rect.width * SCENE.width, y: (event.clientY - rect.top) / rect.height * SCENE.height };
}
function appendPoint(position: Point) {
  if (!drawingBrush) return;
  const from = lastInputPosition ?? position;
  if (lastInputPosition && Math.hypot(from.x - position.x, from.y - position.y) < 0.5) return;
  lastInputPosition = position;
  for (const next of sampleSurfaceSegment(from, position, drawingBrush.radius, state.shape, drawingGesture ?? undefined)) {
    if (!next) {
      activeStroke = null;
      continue;
    }
    if (!activeStroke) {
      activeStroke = { color: drawingBrush.color, points: [] };
      state.strokes.push(activeStroke);
    }
    activeStroke.points.push(next);
  }
  invalidate();
}
function updateCursor() {
  if (!pointerPosition) return;
  const scale = canvas.getBoundingClientRect().width / SCENE.width;
  const mapped = drawingGesture && activePointer !== null ? mapSurfaceGesture(drawingGesture, pointerPosition, state.shape) : null;
  const attachment = drawingGesture && activePointer !== null ? mapped?.attachment : attachToSurface(pointerPosition, state.shape);
  if (!attachment) { cursor.hidden = true; return; }
  if (activePointer !== null) cursor.hidden = false;
  let nozzle = pointerPosition;
  let angle = 0;
  if (attachment) {
    const radius = drawingBrush?.radius ?? brushFor(toolState).radius;
    const frame = surfaceFrame(attachment, state.shape, radius);
    const base = projectWorld(frame.position);
    const normal = projectVector(frame.normal);
    nozzle = { x: base.x + normal.x * radius * 0.45, y: base.y + normal.y * radius * 0.45 };
    angle = Math.max(-30, Math.min(30, normal.x * 30));
  }
  cursor.style.left = `${canvas.offsetLeft + nozzle.x * scale}px`;
  cursor.style.top = `${canvas.offsetTop + nozzle.y * scale}px`;
  cursor.style.transformOrigin = '24% 94.2857%';
  cursor.style.transform = `translate(-24%, -94.2857%) rotate(${angle}deg)`;
}
function updateTools() {
  const brush = brushFor(toolState);
  document.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.tool === toolState.active));
    button.style.setProperty('--cream', toolState.colors[button.dataset.tool as ToolId]);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-pen]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.pen === brush.color));
    button.setAttribute('aria-label', `${brush.name} 색상 ${creamPalette.find(item => item.color === button.dataset.pen)!.name}`);
  });
  $('#pen-name').textContent = creamPalette.find(item => item.color === brush.color)!.name;
  $('#active-tool-name').textContent = brush.name;
  $('#tool-description').textContent = brush.description;
  $('#brush-note').textContent = `${brush.name} · ${brush.description}`;
  $('#tool-palette').setAttribute('aria-label', `${brush.name} 색상`);
  cursor.innerHTML = toolArt(brush.id);
  cursor.style.setProperty('--cream', brush.color);
}
canvas.addEventListener('pointerdown', event => {
  if (activePointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
  const position = eventPosition(event);
  if (!drawingSurface(position, state.shape)) return;
  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  activePointer = event.pointerId;
  pointerPosition = position;
  activeStroke = null;
  drawingBrush = brushFor(toolState);
  drawingGesture = createSurfaceGesture(position, state.shape);
  lastInputPosition = null;
  appendPoint(position);
  cursor.hidden = false;
  updateCursor();
});
canvas.addEventListener('pointermove', event => {
  if (activePointer !== null && activePointer !== event.pointerId) return;
  pointerPosition = eventPosition(event);
  cursor.hidden = !drawingSurface(pointerPosition, state.shape) || (event.pointerType !== 'mouse' && activePointer === null);
  if (activePointer !== null) {
    event.preventDefault();
    const samples = event.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [event]) appendPoint(eventPosition(sample));
  }
  updateCursor();
});
function endPointer(event: PointerEvent) {
  if (event.pointerId !== activePointer) return;
  if (event.type === 'pointerup') {
    pointerPosition = eventPosition(event);
    appendPoint(pointerPosition);
  }
  activePointer = null;
  activeStroke = null;
  drawingBrush = null;
  drawingGesture = null;
  lastInputPosition = null;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  cursor.hidden = event.pointerType !== 'mouse' || !pointerPosition || !drawingSurface(pointerPosition, state.shape);
  updateCursor();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('lostpointercapture', endPointer);
canvas.addEventListener('pointerleave', () => { cursor.hidden = true; });
canvas.addEventListener('contextmenu', event => event.preventDefault());

function selectShape(shape: Shape) {
  state.shape = shape;
  state.strokes = [];
  document.querySelectorAll<HTMLButtonElement>('[data-shape]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.shape === shape)));
  cursor.hidden = true;
  invalidate();
}
function confirmReset(title: string, description: string, action: () => void) {
  if (!state.strokes.length) { action(); return; }
  $('#confirm-title').textContent = title;
  $('#confirm-text').textContent = description;
  confirmAction = action;
  $<HTMLDialogElement>('#confirm-dialog').showModal();
}
document.querySelectorAll<HTMLButtonElement>('[data-shape]').forEach(button => button.addEventListener('click', () => {
  const shape = button.dataset.shape as Shape;
  if (shape === state.shape) return;
  confirmReset('모양을 변경할까요?', '모양을 변경하면 그린 크림이 모두 지워집니다.', () => selectShape(shape));
}));

document.querySelectorAll<HTMLButtonElement>('[data-base]').forEach(button => button.addEventListener('click', () => {
  state.base = button.dataset.base!;
  document.querySelectorAll<HTMLButtonElement>('[data-base]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  $('#base-name').textContent = palette.find(item => item.color === state.base)!.name;
  invalidate();
}));
document.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach(button => button.addEventListener('click', () => {
  selectTool(toolState, button.dataset.tool as ToolId);
  updateTools();
}));
document.querySelectorAll<HTMLButtonElement>('[data-pen]').forEach(button => button.addEventListener('click', () => {
  setToolColor(toolState, button.dataset.pen!);
  updateTools();
}));
$('#reset').addEventListener('click', () => {
  if (!state.strokes.length) { toast('그린 크림이 없습니다.'); return; }
  confirmReset('크림을 초기화할까요?', '모양과 바탕색은 유지하고 그린 크림을 모두 지웁니다.', () => {
    state.strokes = [];
    invalidate();
    toast('크림을 초기화했습니다.');
  });
});
$('#confirm-action').addEventListener('click', () => {
  confirmAction?.();
  confirmAction = null;
  $<HTMLDialogElement>('#confirm-dialog').close();
});
$('#help').addEventListener('click', () => $<HTMLDialogElement>('#help-dialog').showModal());
document.querySelectorAll<HTMLButtonElement>('[data-close]').forEach(button => button.addEventListener('click', () => $<HTMLDialogElement>(`#${button.dataset.close}`).close()));
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
}));
$('#finish').addEventListener('click', async () => {
  const button = $<HTMLButtonElement>('#finish');
  button.disabled = true;
  button.textContent = '사진 생성 중…';
  cursor.hidden = true;
  try {
    photoBlob = await createPhoto(state);
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = URL.createObjectURL(photoBlob);
    $<HTMLImageElement>('#photo').src = photoUrl;
    const file = new File([photoBlob], 'little-cream.png', { type: 'image/png' });
    $('#share').hidden = !(typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }));
    $<HTMLDialogElement>('#photo-dialog').showModal();
  } catch (error) {
    toast(error instanceof Error ? error.message : '사진 생성에 실패했습니다. 다시 시도하세요.');
  } finally {
    button.disabled = false;
    button.innerHTML = `완성 ${icon('arrow')}`;
  }
});
$('#save').addEventListener('click', () => {
  if (!photoBlob) return;
  downloadPhoto(photoBlob);
  toast('PNG 다운로드를 시작했습니다.');
});
$('#share').addEventListener('click', async () => {
  if (!photoBlob) return;
  try {
    await navigator.share({ files: [new File([photoBlob], 'little-cream.png', { type: 'image/png' })], title: '나만의 레터링 케이크' });
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) toast('공유를 지원하지 않는 환경입니다. PNG로 저장하세요.');
  }
});
$('#new-cake').addEventListener('click', () => {
  $<HTMLDialogElement>('#photo-dialog').close();
  confirmReset('새 케이크를 만들까요?', '현재 그린 크림이 지워집니다. 필요한 경우 먼저 PNG를 저장하세요.', () => {
    selectShape('heart');
    $<HTMLButtonElement>(`[data-base="${palette[2].color}"]`).click();
    Object.assign(toolState, createToolState());
    updateTools();
    toast('새 케이크를 만들었습니다.');
  });
});
new ResizeObserver(fitCanvas).observe(canvas);
fitCanvas();
