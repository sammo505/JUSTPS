// Deterministic gradient "photo" placeholders, keyed by genre + seed.
// Used until real images are uploaded to Supabase Storage.

const PALETTES: Record<string, string[]> = {
  Landscape: ["#1a2740", "#5b4a5a", "#c8703a", "#eaa63c"],
  Street: ["#0c1220", "#1d2b44", "#38405c", "#5a4a52"],
  Portrait: ["#0e0b0a", "#2a1c14", "#5a3c1f", "#d8b46a"],
  Astro: ["#05070f", "#0b1226", "#141d33", "#2a3a66"],
  Nature: ["#15211c", "#1f3229", "#2c4a34", "#5a8a6a"],
  Architecture: ["#2a2b2e", "#3a3b3f", "#17181a", "#55565a"],
  Macro: ["#1a1220", "#2a1a2c", "#0e0810", "#a05a8a"],
  Default: ["#171310", "#2a2016", "#3a2c1a", "#d8b46a"],
};

export function artGradient(genre?: string, seed = 1): string {
  const p = PALETTES[genre || "Default"] || PALETTES.Default;
  const a = (seed * 47) % 360;
  return `linear-gradient(${a}deg, ${p[0]} 0%, ${p[1]} 42%, ${p[2]} 72%, ${p[3]} 100%)`;
}

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 1000;
}

// An inline SVG gradient as a data URI — usable as an <img src> placeholder.
export function artDataURI(seed = 1, genre?: string): string {
  const p = PALETTES[genre || "Default"] || PALETTES.Default;
  const a = (seed * 47) % 360;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='520'>` +
    `<defs><linearGradient id='g' gradientTransform='rotate(${a})'>` +
    `<stop offset='0' stop-color='${p[0]}'/><stop offset='.42' stop-color='${p[1]}'/>` +
    `<stop offset='.72' stop-color='${p[2]}'/><stop offset='1' stop-color='${p[3]}'/>` +
    `</linearGradient></defs><rect width='400' height='520' fill='url(#g)'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
