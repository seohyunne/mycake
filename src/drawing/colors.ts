export function mixWhite(color: string, amount: number): string {
  const value = Number.parseInt(color.slice(1), 16);
  const weight = Math.min(1, Math.max(0, amount));
  const channels = [value >> 16, (value >> 8) & 255, value & 255];
  return `#${channels.map(channel => Math.round(channel + (255 - channel) * weight).toString(16).padStart(2, '0')).join('')}`;
}

// No gray/brown tint or dark edge: material colors stay at least as light as
// the selected swatch, even where stamps overlap or a stroke crosses surfaces.
export function creamSurfaceColor(color: string, light: number): string {
  return mixWhite(color, 0.025 + Math.min(1, Math.max(0, light)) * 0.43);
}
