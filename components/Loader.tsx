"use client";
import { useEffect, useRef, useState } from "react";

export default function Loader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    // Tell the hero it can start (the intro plays on every full page load).
    const markDone = () => {
      (window as unknown as { __justpsLoaded?: boolean }).__justpsLoaded = true;
      window.dispatchEvent(new Event("justps:loaded"));
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cv = canvasRef.current!;
    const ctx = cv.getContext("2d")!;
    const W = 420, cx = 210, cy = 210, cream = "#f3eee4", amber = "#d8b46a";

    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };
    const camera = (t: number) => {
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.fillStyle = "#191510"; ctx.strokeStyle = cream; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(120, 104); ctx.lineTo(133, 80); ctx.lineTo(177, 80); ctx.lineTo(190, 104); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cream; ctx.fillRect(145, 71, 20, 7);
      ctx.fillStyle = "#191510"; ctx.strokeStyle = cream; ctx.lineWidth = 2.6; rr(62, 100, 176, 120, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(243,238,228,.08)"; rr(62, 116, 20, 88, 10); ctx.fill();
      ctx.fillStyle = amber; rr(88, 90, 22, 13, 4); ctx.fill();
      ctx.fillStyle = "rgba(216,180,106,.85)"; ctx.beginPath(); ctx.arc(214, 120, 5, 0, 7); ctx.fill();
      const lx = 150, ly = 164, LR = 48;
      ctx.beginPath(); ctx.arc(lx, ly, LR, 0, 7); ctx.strokeStyle = amber; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(lx, ly, LR - 8, 0, 7); ctx.strokeStyle = "rgba(243,238,228,.32)"; ctx.lineWidth = 1.5; ctx.stroke();
      const hole = 6 + t * 27;
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, hole + 16);
      g.addColorStop(0, `rgba(255,243,208,${0.5 + t * 0.4})`); g.addColorStop(0.6, `rgba(216,180,106,${0.18 + t * 0.2})`); g.addColorStop(1, "rgba(216,180,106,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, hole + 16, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(lx, ly); ctx.rotate((1 - t) * 0.8);
      for (let i = 0; i < 7; i++) {
        const a = (i * 2 * Math.PI) / 7, b = a + (2 * Math.PI) / 7;
        const ax = hole * Math.cos(a), ay = hole * Math.sin(a), bx = hole * Math.cos(b), by = hole * Math.sin(b);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo((LR - 10) * Math.cos(a), (LR - 10) * Math.sin(a)); ctx.strokeStyle = `rgba(216,180,106,${0.28 + t * 0.35})`; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.strokeStyle = "rgba(243,238,228,.55)"; ctx.lineWidth = 1.4; ctx.stroke();
      }
      ctx.restore();
    };
    const leader = (rot: number) => {
      ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = "rgba(243,238,228,.16)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 198, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 170, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -198); ctx.lineTo(0, -92); ctx.moveTo(0, 198); ctx.lineTo(0, 92); ctx.moveTo(-198, 0); ctx.lineTo(-92, 0); ctx.moveTo(198, 0); ctx.lineTo(92, 0); ctx.stroke();
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI) / 30, r1 = 198, r2 = 198 - (i % 5 === 0 ? 13 : 6);
        ctx.beginPath(); ctx.moveTo(r1 * Math.cos(a), r1 * Math.sin(a)); ctx.lineTo(r2 * Math.cos(a), r2 * Math.sin(a)); ctx.strokeStyle = `rgba(243,238,228,${i % 5 === 0 ? 0.34 : 0.13})`; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.rotate(rot); ctx.fillStyle = "rgba(216,180,106,.1)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 196, -Math.PI / 2, -Math.PI / 2 + 1.1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(216,180,106,.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -196); ctx.stroke(); ctx.restore();
    };
    const s = 0.82;
    const draw = (t: number, rot: number) => { ctx.clearRect(0, 0, W, W); leader(rot); ctx.save(); ctx.translate(cx - 150 * s, cy - 150 * s); ctx.scale(s, s); camera(t); ctx.restore(); };

    const start = performance.now(); const dur = reduce ? 200 : 1300; let stop = false;
    const frame = (now: number) => { const p = Math.min(1, (now - start) / dur); const e = 1 - Math.pow(1 - p, 3); draw(e, reduce ? 0 : ((now - start) / 1000) * 1.6); if (!stop) requestAnimationFrame(frame); };
    requestAnimationFrame(frame);

    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@*/<>=+";
    const word = "JUSTPS";
    const wordEl = wordRef.current!;
    wordEl.innerHTML = "";
    const spans = [...word].map((ch) => { const sp = document.createElement("span"); sp.dataset.f = ch; wordEl.appendChild(sp); return sp; });
    if (reduce) spans.forEach((sp) => { sp.textContent = sp.dataset.f!; sp.classList.add("set"); });
    else {
      const decStart = performance.now() + 450, per = 180;
      const decode = (now: number) => {
        let done = true;
        spans.forEach((sp, i) => {
          const t = (now - decStart - i * per * 0.7) / (per * 1.5);
          if (t >= 1) { if (!sp.classList.contains("set")) { sp.textContent = sp.dataset.f!; sp.classList.add("set"); } }
          else if (t > 0) { done = false; sp.textContent = glyphs[(Math.random() * glyphs.length) | 0]; }
          else { done = false; sp.textContent = ""; }
        });
        if (done) spans.forEach((sp) => { sp.textContent = sp.dataset.f!; sp.classList.add("set"); });
        else requestAnimationFrame(decode);
      };
      requestAnimationFrame(decode);
    }

    const finishAt = reduce ? 400 : 2200;
    if (barRef.current) { requestAnimationFrame(() => { const b = barRef.current!; b.style.transition = `width ${finishAt - 250}ms cubic-bezier(.5,.1,.2,1)`; b.style.width = "100%"; }); }
    const t1 = setTimeout(() => {
      setGone(true);
      markDone();
    }, finishAt);
    const t2 = setTimeout(() => { stop = true; }, finishAt + 900);
    document.body.style.overflow = "hidden";
    const t3 = setTimeout(() => { document.body.style.overflow = ""; }, finishAt);
    return () => { stop = true; clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); document.body.style.overflow = ""; };
  }, []);

  return (
    <div
      aria-hidden
      className="loader-root fixed inset-0 z-[200] flex flex-col items-center justify-start gap-6 bg-[#0e0d0b] transition-opacity duration-700"
      style={{ paddingTop: "15vh", opacity: gone ? 0 : 1, visibility: gone ? "hidden" : "visible", pointerEvents: gone ? "none" : "auto" }}
    >
      <canvas ref={canvasRef} width={420} height={420} style={{ width: 210, height: 210, filter: "drop-shadow(0 0 34px rgba(216,180,106,.22))" }} />
      <div ref={wordRef} className="ld-word" />
      <div className="font-mono text-[.64rem] uppercase tracking-[.32em] text-[#a59f92]">
        JUST Photographic Society · Est. 2016
      </div>
      <span className="block h-[2px] w-[220px] max-w-[60vw] overflow-hidden rounded bg-white/10">
        <span ref={barRef} className="block h-full w-0" style={{ background: "linear-gradient(90deg,#b0863c,#d8b46a)", boxShadow: "0 0 12px #d8b46a" }} />
      </span>
      <style>{`
        .ld-word { font-family: var(--font-mono, ui-monospace, monospace); font-weight: 700; font-size: clamp(1.7rem,1rem + 3vw,2.5rem); letter-spacing: .5em; padding-left: .5em; display: flex; min-height: 1.2em; color: #f1ece1; }
        .ld-word span { display: inline-block; min-width: .62em; text-align: center; color: #d8b46a; text-shadow: 0 0 20px #d8b46a; transition: color .35s, text-shadow .35s; }
        .ld-word span.set { color: #f1ece1; text-shadow: none; }
      `}</style>
    </div>
  );
}
