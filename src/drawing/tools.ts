import { mixWhite } from './colors';

export type ToolId = 'piping' | 'deco';
export interface ToolState {
  active: ToolId;
  colors: Record<ToolId, string>;
}
export const palette = [
  { name: '밀크 화이트', color: '#fffaf1' }, { name: '버터 옐로', color: '#f7e9bc' },
  { name: '딸기 핑크', color: '#f5d5d7' }, { name: '피치', color: '#f6dccb' },
  { name: '라벤더', color: '#e2d9ed' }, { name: '베이비 블루', color: '#d6e5f0' },
  { name: '민트', color: '#d8eae1' }, { name: '피스타치오', color: '#e2e8cc' },
  { name: '밀크티', color: '#e6d6c6' }, { name: '코코아', color: '#c5ab9c' },
];
export const creamPalette = palette.map(item => ({ ...item, color: mixWhite(item.color, 0.35) }));
export const tools: { id: ToolId; name: string; description: string; radius: number }[] = [
  { id: 'piping', name: '짤주머니', description: '굵은 크림', radius: 15 },
  { id: 'deco', name: '데코펜', description: '가는 글씨·그림', radius: 6 },
];
export function createToolState(): ToolState {
  return { active: 'piping', colors: { piping: creamPalette[0].color, deco: creamPalette[9].color } };
}
export function brushFor(state: ToolState) {
  const tool = tools.find(item => item.id === state.active)!;
  return { ...tool, color: state.colors[state.active] };
}
export function selectTool(state: ToolState, tool: ToolId): void {
  state.active = tool;
}
export function setToolColor(state: ToolState, color: string): void {
  state.colors[state.active] = color;
}
