import type { ToolId } from './tools';

// Both illustrations end at (24, 132), keeping the nozzle aligned with the pointer.
export function toolArt(tool: ToolId): string {
  const common = 'viewBox="0 0 100 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"';
  if (tool === 'piping') {
    return `<svg ${common}>
      <path d="M47 22 43 7 56 13 66 3 69 19 82 15 74 32Z" fill="#f4eee4" stroke="#b9aa96" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M45 29C30 39 18 50 20 67c1 13 5 26 9 41l10 5c15-17 31-36 40-55 6-13 2-25-8-31Z" fill="var(--cream)" stroke="#b9aa96" stroke-width="1.3"/>
      <path d="M49 35C35 48 29 61 33 81l4 18M65 36C69 51 59 74 48 90" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
      <path d="m46 27 24 1" stroke="#c5a387" stroke-width="5" stroke-linecap="round"/>
      <path d="m29 105 11 6-16 21-2-2Z" fill="#d3d5d4" stroke="#929c9a" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="m32 111-8 17" stroke="#fff" stroke-width="2"/>
      <path d="m24 132 2-3" stroke="var(--cream)" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg ${common}>
    <path d="m66 10 14 6-7 17-14-6Z" fill="#a98a71" stroke="#8b725e" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="m59 27 14 6-30 75-14-6Z" fill="var(--cream)" stroke="#b9aa96" stroke-width="1.3"/>
    <path d="m62 35-24 61" stroke="#fff" stroke-width="4" opacity=".65" stroke-linecap="round"/>
    <path d="m58 47 10 4-15 37-10-4Z" fill="#fffcf3" stroke="#c9b8a5" stroke-width=".8"/>
    <path d="m51 62 10 4m-13 3 10 4" stroke="#c9b8a5" stroke-width="1.2"/>
    <path d="m29 102 14 6-10 13-9 11-1-2Z" fill="#f4eee2" stroke="#b9aa96" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="m24 132 3-5" stroke="var(--cream)" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
