import type { createClient } from "@/lib/supabase/client";

type SB = ReturnType<typeof createClient>;

/** Resize + re-encode an image in the browser so uploads are small and load smoothly.
 *  Returns the original file if it can't be decoded (e.g. HEIC on non-Safari) or if compression doesn't help. */
export async function compressImage(file: File, maxDim = 1920, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();

    const toBlob = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));
    let out = await toBlob("image/webp");
    if (!out || out.type !== "image/webp") out = await toBlob("image/jpeg"); // Safari can't encode WebP
    if (!out || out.size >= file.size) return file;

    const ext = out.type === "image/webp" ? "webp" : "jpg";
    return new File([out], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.${ext}`, { type: out.type });
  } catch {
    return file;
  }
}

/** Compress (optionally) and upload to the public `photos` bucket; returns the public URL. */
export async function uploadImage(sb: SB, file: File, folder: string, maxDim = 1920, compress = true): Promise<string> {
  const small = compress ? await compressImage(file, maxDim) : file;
  const base = small.name.toLowerCase().replace(/[^\w.]+/g, "-");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${base}`;
  const { error } = await sb.storage.from("photos").upload(path, small, {
    cacheControl: "31536000",
    contentType: small.type || undefined,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
}

/** ".../storage/v1/object/public/photos/<path>" -> "<path>" (for deleting replaced files). */
export function storagePathFromUrl(url: string): string | null {
  const m = url.match(/\/storage\/v1\/object\/public\/photos\/([^?]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

export const kb = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
