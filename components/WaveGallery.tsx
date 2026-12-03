"use client";
import { useEffect, useRef, useState } from "react";

type Img = { src: string; alt?: string };

const seeded = (n: number) => {
  let s = (n * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

/** A continuous stream of floating photographs. Each frame we compute every
 *  card's distance from the horizontal centre and drive scale + opacity + Y
 *  from it, so photos grow as they pass the centre and shrink as they leave.
 *  Infinite, seamless, no carousel / buttons / snapping. */
export default function WaveGallery({ images }: { images: Img[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<HTMLButtonElement[]>([]);
  const mouse = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const nearestRef = useRef(9999);
  const [open, setOpen] = useState<Img | null>(null);

  const copies = images.length < 10 ? 6 : 2;
  const list = Array.from({ length: copies }).flatMap(() => images);
  const props = list.map((_, k) => {
    const r = seeded(k + 7);
    return { rot: r() * 16 - 8, voff: r() * 2 - 1, size: 0.85 + r() * 0.32 };
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = nodesRef.current.filter(Boolean);
    let offset = 0, last = performance.now(), hover = false, raf = 0;

    const onMove = (e: MouseEvent) => {
      const r = wrap.getBoundingClientRect();
      mouse.current.tx = (e.clientX - r.left - r.width / 2) / r.width;
      mouse.current.ty = (e.clientY - r.top - r.height / 2) / r.height;
    };
    const onEnter = () => (hover = true);
    const onLeave = () => (hover = false);
    wrap.addEventListener("mousemove", onMove);
    wrap.addEventListener("mouseenter", onEnter);
    wrap.addEventListener("mouseleave", onLeave);

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const W = wrap.clientWidth;
      const H = wrap.clientHeight;
      const base = W < 640 ? 0.62 : W < 1024 ? 0.82 : 1;
      const CARD_W = 236 * base, CARD_H = 158 * base, GAP = 12 * base, STEP = CARD_W * 0.6 + GAP;
      const beltLen = nodes.length * STEP;

      const near = nearestRef.current;
      const dwell = 0.4 + 0.6 * Math.min(near / (STEP * 0.5), 1); // linger while a photo sits at the centre
      const speed = (hover ? 15 : 62) * dwell;
      if (!reduce) offset += speed * dt;
      if (offset >= beltLen) offset -= beltLen;

      mouse.current.x += (mouse.current.tx - mouse.current.x) * 0.06;
      mouse.current.y += (mouse.current.ty - mouse.current.y) * 0.06;

      const centre = W / 2;
      const wl = Math.max(W * 1.25, 780);
      const amp = Math.min(H * 0.07, 52);
      let minAbs = 1e9;

      nodes.forEach((el, k) => {
        const raw = (k * STEP + offset) % beltLen; // 0 .. beltLen, moving right
        const x = raw - CARD_W; // enter fully off the left edge
        if (x < -CARD_W - 2 || x > W + 2) {
          el.style.visibility = "hidden";
          return;
        }
        el.style.visibility = "visible";
        const p = props[k];
        const cx = x + CARD_W / 2;

        const ad = Math.abs(cx - centre);
        if (ad < minAbs) minAbs = ad;
        const d = Math.min(ad / (W * 0.6), 1);
        const focus = 1 - d; // single peak at the centre
        const scale = (0.42 + 1.4 * Math.pow(focus, 2)) * p.size; // only the middle grows large, gradually
        const opacity = 0.32 + 0.68 * Math.pow(focus, 0.85);

        const wave = amp * 0.5 * Math.sin((cx / wl) * Math.PI * 2);
        const parX = mouse.current.x * 20 * (0.4 + 0.6 * d);
        const parY = mouse.current.y * 14 * (0.4 + 0.6 * d);
        // near the edges photos sit on one line (serial); at the centre they scatter
        const y = H / 2 - CARD_H / 2 + wave + p.voff * amp * (0.25 + 0.6 * focus) + parY;

        el.style.width = `${CARD_W}px`;
        el.style.height = `${CARD_H}px`;
        el.style.transform = `translate(${x + parX}px, ${y}px) rotate(${p.rot}deg) scale(${scale})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(focus * 1000));
      });
      nearestRef.current = minAbs;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      wrap.removeEventListener("mousemove", onMove);
      wrap.removeEventListener("mouseenter", onEnter);
      wrap.removeEventListener("mouseleave", onLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.length]);

  return (
    <div
      ref={wrapRef}
      className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden"
      style={{ height: "100%", minHeight: 420, background: "#efe9dc" }}
    >
      {list.map((im, k) => (
        <button
          key={k}
          ref={(n) => {
            if (n) nodesRef.current[k] = n;
          }}
          onClick={() => setOpen(im)}
          aria-label={im.alt || "photograph"}
          className="absolute left-0 top-0 origin-center overflow-hidden rounded-xl border border-black/10 bg-white shadow-[0_20px_50px_rgba(20,15,8,.2)] will-change-transform"
          style={{ width: 232, height: 158 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={im.src} alt={im.alt || ""} className="h-full w-full object-cover" draggable={false} />
        </button>
      ))}

      {open && (
        <div
          onClick={() => setOpen(null)}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 p-6 backdrop-blur-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={open.src}
            alt={open.alt || ""}
            className="max-h-[86vh] max-w-[92vw] rounded-lg border border-white/15 shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
