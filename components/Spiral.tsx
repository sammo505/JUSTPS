"use client";
import { useState } from "react";
import { artGradient } from "@/lib/art";
import type { GalleryRow } from "@/lib/data";

/** ReactBits-style spiral: cards on a golden-angle (phyllotaxis) spiral.
 *  The disc rotates slowly; each card counter-rotates to stay upright. */
export default function Spiral({ items }: { items: GalleryRow[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = Math.max(items.length, 1);
  const GA = 137.5 * (Math.PI / 180);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[680px] select-none">
      <div
        className="spiral-rot absolute inset-0"
        style={{ animationPlayState: hover !== null ? "paused" : "running" }}
      >
        {items.map((it, i) => {
          const r = 6 + 42 * Math.sqrt(i / n);
          const a = i * GA;
          const x = 50 + r * Math.cos(a);
          const y = 50 + r * Math.sin(a);
          const isOn = hover === i;
          return (
            <div
              key={it.id}
              className="absolute"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                zIndex: isOn ? 50 : 10,
                transform: `translate(-50%,-50%) scale(${isOn ? 1.25 : 1})`,
                transition: "transform .3s",
              }}
            >
              <div className="spiral-card">
                <button
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  className="relative block overflow-hidden rounded-xl border border-line shadow-xl outline-none"
                  style={{ width: "clamp(78px,15vw,120px)", aspectRatio: "3/4" }}
                  aria-label={it.title || "frame"}
                >
                  <span
                    className="block h-full w-full"
                    style={{ background: it.image_url ? undefined : artGradient(undefined, i * 53 + 5) }}
                  >
                    {it.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.image_url} alt={it.title || ""} className="h-full w-full object-cover" />
                    )}
                  </span>
                  <span
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2 text-left font-serif text-[.7rem] text-ink transition-opacity"
                    style={{ opacity: isOn ? 1 : 0 }}
                  >
                    {it.title}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
        <div className="font-serif text-2xl">Featured</div>
        <div className="label mt-1">Gallery</div>
      </div>

      <style>{`
        @keyframes spiralSpin { to { transform: rotate(360deg); } }
        @keyframes spiralSpinRev { to { transform: rotate(-360deg); } }
        .spiral-rot { animation: spiralSpin 70s linear infinite; }
        .spiral-card { animation: spiralSpinRev 70s linear infinite; transform-origin: center; }
        @media (prefers-reduced-motion: reduce) {
          .spiral-rot, .spiral-card { animation: none; }
        }
      `}</style>
    </div>
  );
}
