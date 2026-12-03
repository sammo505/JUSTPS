"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { artGradient } from "@/lib/art";
import { ThemeSwatches } from "@/components/fx";
import { optimized, srcSetFor } from "@/lib/img";

const SLIDES = ["Landscape", "Street", "Portrait", "Nature", "Astro"];
const INTERVAL = 5500;
const LINES: { text: string; cls: string; gold?: boolean }[] = [
  { text: "JUST", cls: "text-[clamp(3.6rem,13vw,9rem)] leading-[.9] text-[#f4efe6]" },
  { text: "Photographic Society", cls: "mt-2 text-[clamp(2rem,6.8vw,5rem)]", gold: true },
];
const FULL_TITLE = LINES.map((l) => l.text).join(" ");

export default function Hero({ images }: { images?: string[] }) {
  const photos = images && images.length ? images : null;
  const n = photos ? photos.length : SLIDES.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const touchX = useRef<number | null>(null);

  /* ---------- robotic decode, word-safe wrapping, width-stable letters ---------- */
  useEffect(() => {
    const root = titleRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*/<>";
    const cells: { real: HTMLSpanElement; glyph: HTMLSpanElement; ord: number }[] = [];
    let ord = 0;

    root.querySelectorAll<HTMLElement>("[data-line]").forEach((line) => {
      const text = line.dataset.line || "";
      line.textContent = "";
      text.split(" ").forEach((word, wi, words) => {
        const w = document.createElement("span");
        w.style.display = "inline-block";
        w.style.whiteSpace = "nowrap";
        [...word].forEach((c) => {
          const cell = document.createElement("span");
          cell.style.position = "relative";
          cell.style.display = "inline-block";
          const real = document.createElement("span");
          real.textContent = c;
          real.style.opacity = reduce ? "1" : "0";
          real.style.transition = "opacity .25s ease";
          const glyph = document.createElement("span");
          glyph.setAttribute("aria-hidden", "true");
          glyph.style.cssText = "position:absolute;inset:0;text-align:center;";
          cell.append(real, glyph);
          w.appendChild(cell);
          cells.push({ real, glyph, ord: ord++ });
        });
        line.appendChild(w);
        if (wi < words.length - 1) line.appendChild(document.createTextNode(" "));
      });
      line.style.visibility = "visible";
    });
    if (reduce) return;

    let raf = 0;
    let started = false;
    const per = 22;
    const hold = 200;
    let start = 0;
    const tick = (now: number) => {
      let done = true;
      for (const c of cells) {
        const t = now - start - c.ord * per;
        if (t < 0) {
          done = false;
        } else if (t < hold) {
          done = false;
          c.glyph.textContent = GL[(Math.random() * GL.length) | 0];
        } else if (c.glyph.textContent !== "") {
          c.glyph.textContent = "";
          c.real.style.opacity = "1";
        }
      }
      if (!done) raf = requestAnimationFrame(tick);
    };
    const begin = () => {
      if (started) return;
      started = true;
      start = performance.now() + 150;
      raf = requestAnimationFrame(tick);
    };
    const w = window as unknown as { __justpsLoaded?: boolean };
    let fallback: ReturnType<typeof setTimeout> | undefined;
    if (w.__justpsLoaded || document.documentElement.classList.contains("seen")) begin();
    else {
      window.addEventListener("justps:loaded", begin, { once: true });
      fallback = setTimeout(begin, 2600);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("justps:loaded", begin);
      if (fallback) clearTimeout(fallback);
      cells.forEach((c) => {
        c.glyph.textContent = "";
        c.real.style.opacity = "1";
      });
    };
  }, []);

  /* ---------- autoplay ---------- */
  useEffect(() => {
    if (paused || n < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), INTERVAL);
    return () => clearInterval(t);
  }, [paused, n]);

  const go = (d: number) => {
    setI((v) => (v + d + n) % n);
    setPaused(true);
    setTimeout(() => setPaused(false), 9000);
  };

  return (
    <section
      className="relative flex min-h-[100svh] items-end overflow-hidden bg-[#0c0b0a]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* slides */}
      <div className="absolute inset-0">
        {photos
          ? photos.map((src, k) => (
              <div
                key={src + k}
                className="absolute inset-0 overflow-hidden transition-opacity duration-[1600ms] ease-out"
                style={{ opacity: k === i ? 1 : 0 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={optimized(src, 1920, 75)}
                  srcSet={srcSetFor(src)}
                  sizes="100vw"
                  alt=""
                  loading={k === 0 ? "eager" : "lazy"}
                  onError={(e) => {
                    // optimiser unavailable → fall back to the original file
                    const img = e.currentTarget;
                    if (img.src !== src) {
                      img.removeAttribute("srcset");
                      img.src = src;
                    }
                  }}
                  decoding="async"
                  className="h-full w-full object-cover"
                  style={{
                    filter: "brightness(.95) saturate(1.05)",
                    animation: k === i ? `kenburns ${INTERVAL + 1600}ms ease-out both` : undefined,
                  }}
                />
              </div>
            ))
          : SLIDES.map((g, k) => (
              <div
                key={g}
                className="absolute inset-0 transition-opacity duration-[1600ms]"
                style={{ opacity: k === i ? 1 : 0, background: artGradient(g, k * 90 + 7) }}
              />
            ))}
      </div>

      {/* legibility overlays — only where the text sits, the rest of the photo stays bright */}
      <div
        aria-hidden
        className="absolute inset-0 hidden md:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(8,7,6,.82) 0%, rgba(8,7,6,.55) 28%, rgba(8,7,6,.14) 55%, rgba(8,7,6,0) 72%)",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 md:hidden"
        style={{ background: "linear-gradient(0deg, rgba(8,7,6,.92) 0%, rgba(8,7,6,.62) 45%, rgba(8,7,6,.12) 75%, rgba(8,7,6,.3) 100%)" }}
      />

      {/* copy */}
      <div className="relative z-10 mx-auto w-full max-w-site px-5 pb-28 sm:px-8 md:pb-32">
        <span className="fadeup label block !text-[#f4efe6]/85" style={{ animationDelay: ".2s" }}>
          Est. 2016 · Jashore, Bangladesh
        </span>
        <h1 ref={titleRef} aria-label={FULL_TITLE} className="mt-4 max-w-[16ch] font-serif leading-[1.02] sm:max-w-none">
          {LINES.map((l) => (
            <span
              key={l.text}
              aria-hidden
              data-line={l.text}
              className={`block ${l.cls}`}
              style={l.gold ? { color: "rgb(var(--c-accent))", textShadow: "0 2px 30px rgba(0,0,0,.35)" } : undefined}
            >
              {l.text}
            </span>
          ))}
        </h1>
        <div className="fadeup mt-8 flex flex-wrap gap-3 sm:gap-4" style={{ animationDelay: ".5s" }}>
          <Link
            href="/events"
            className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-onaccent transition hover:brightness-110 active:scale-[.98] sm:px-7"
          >
            Explore Events <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
          </Link>
          <Link
            href="/join"
            className="rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-[#f4efe6] backdrop-blur transition hover:border-white/60 hover:bg-white/15 sm:px-7"
          >
            Join the Society
          </Link>
        </div>
        <div className="fadeup" style={{ animationDelay: ".75s" }}>
          <ThemeSwatches className="mt-7" />
        </div>
      </div>

      {/* controls */}
      {n > 1 && (
        <>
          <div className="absolute bottom-32 right-5 z-20 hidden gap-2 sm:right-8 sm:flex">
            {[
              [-1, "‹", "Previous"],
              [1, "›", "Next"],
            ].map(([d, ch, label]) => (
              <button
                key={label as string}
                onClick={() => go(d as number)}
                aria-label={label as string}
                className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/25 text-[#f4efe6] backdrop-blur transition hover:border-accent hover:text-accent"
              >
                {ch}
              </button>
            ))}
          </div>
          <div className="absolute bottom-16 left-5 z-20 flex gap-1.5 sm:left-8">
            {Array.from({ length: n }).map((_, k) => (
              <button
                key={k}
                onClick={() => go(k - i)}
                aria-label={`Slide ${k + 1}`}
                className="relative h-[3px] overflow-hidden rounded-full bg-white/20 transition-all duration-500"
                style={{ width: k === i ? 46 : 22 }}
              >
                {k === i && (
                  <span
                    key={`${i}-${paused}`}
                    className="absolute inset-y-0 left-0 bg-accent"
                    style={{ animation: paused ? undefined : `grow ${INTERVAL}ms linear both`, width: paused ? "100%" : undefined }}
                  />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
