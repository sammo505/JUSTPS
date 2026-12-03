// Route Supabase photos through Next.js' image optimizer so each device downloads a
// right-sized WebP instead of the full original (the biggest cause of slow pages).

const SUPABASE = /^https:\/\/[^/]+\.supabase\.co\//;
const WIDTHS = [640, 1080, 1920]; // must be in next.config deviceSizes

export function optimized(src: string | null | undefined, w: number, q = 72): string {
  if (!src || !SUPABASE.test(src)) return src || "";
  return `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=${q}`;
}

export function srcSetFor(src: string | null | undefined): string | undefined {
  if (!src || !SUPABASE.test(src)) return undefined;
  return WIDTHS.map((w) => `${optimized(src, w)} ${w}w`).join(", ");
}

/** Small admin/preview thumbnail. */
export const thumb = (src: string | null | undefined) => optimized(src, 384, 70);
