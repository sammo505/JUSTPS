"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import SphereGallery3D from "./SphereGallery3D";
import { Lightbox } from "./fx";
import { optimized } from "@/lib/img";

/** "216 180 106" (CSS var) -> "#d8b46a" so the WebGL core follows the active theme accent. */
function accentHex(): string {
  try {
    const v = getComputedStyle(document.body).getPropertyValue("--c-accent").trim().split(/\s+/).map(Number);
    if (v.length === 3 && v.every((n) => Number.isFinite(n))) return "#" + v.map((n) => n.toString(16).padStart(2, "0")).join("");
  } catch {}
  return "#8aa4ff";
}

export default function GalleryStream({
  images,
  background = "transparent",
}: {
  images: { image: string; link: string }[];
  background?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(100);
  const [accent, setAccent] = useState("#8aa4ff");
  const [idx, setIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    // Portrait screens have a narrow horizontal field of view: pull the camera back so frames stay on screen.
    const fit = () => {
      const a = el.clientWidth / Math.max(1, el.clientHeight);
      setScale(a >= 1 ? 100 : Math.max(50, Math.round(100 * a * 1.08)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const upd = () => setAccent(accentHex());
    upd();
    window.addEventListener("justps:theme", upd);
    return () => {
      ro.disconnect();
      window.removeEventListener("justps:theme", upd);
    };
  }, []);

  const items = useMemo(() => images.filter((i) => i.link).map((i) => ({ src: i.link })), [images]);
  // small textures for the sphere (full size only opens in the lightbox)
  const tiles = useMemo(() => images.map((i) => ({ image: optimized(i.image, 640, 70), link: i.link })), [images]);

  return (
    <div ref={wrap} className="h-full w-full">
      <SphereGallery3D
        images={tiles}
        branches={Math.max(1, Math.min(60, images.length))}
        background={background}
        scale={scale}
        size={27}
        speed={9}
        core={{ coreSize: 18, coreColor: `${accent}66`, lineColor: `${accent}2e` }}
        onSelect={(url) => {
          const i = items.findIndex((x) => x.src === url);
          if (i >= 0) setIdx(i);
        }}
      />
      <Lightbox items={items} index={idx} onClose={() => setIdx(null)} onIndex={setIdx} />
    </div>
  );
}
