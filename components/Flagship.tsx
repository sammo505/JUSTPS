"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { artGradient } from "@/lib/art";
import type { EventRow } from "@/lib/data";
import { SmoothImage } from "@/components/fx";

function when(date: string | null) {
  if (!date) return "";
  return new Date(date)
    .toLocaleDateString("en-US", { month: "short", year: "numeric" })
    .toUpperCase();
}

/** How many panels fit side by side at this width. */
function fitCount(w: number) {
  if (w < 640) return 4;
  if (w < 1024) return 5;
  if (w < 1280) return 6;
  return 7;
}

const AUTOPLAY = 4500;

/**
 * Expanding panels in a single rotating row.
 * All panels start the same size; clicking (or tapping) one expands it, and the
 * "View the photowork" button inside opens the event. Extra events rotate in with
 * the ‹ › arrows (and slowly on their own while nothing is open).
 * Phones: panels stacked top-to-bottom; larger screens: side-by-side columns.
 */
export default function Flagship({ events }: { events: EventRow[] }) {
  const n = events.length;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [fit, setFit] = useState(7);
  const [start, setStart] = useState(0);
  const [hovering, setHovering] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const [canHover, setCanHover] = useState(false);
  useEffect(() => {
    setCanHover(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }, []);

  useEffect(() => {
    const set = () => {
      setMobile(window.innerWidth < 640);
      setFit(fitCount(window.innerWidth));
    };
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);

  const count = Math.min(fit, n);
  const rotates = n > count;
  const shown = Array.from({ length: count }, (_, k) => ({
    e: events[(start + k) % n],
    idx: (start + k) % n,
  }));

  const shift = useCallback(
    (dir: 1 | -1) => {
      if (!rotates) return;
      setActiveId(null);
      setStart((s) => (s + dir + n) % n);
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (!reduce)
        strip.current?.animate(
          [
            {
              transform: `translate${mobile ? "Y" : "X"}(${dir * 36}px)`,
              opacity: 0.35,
            },
            { transform: "none", opacity: 1 },
          ],
          { duration: 480, easing: "cubic-bezier(.2,.7,.2,1)" },
        );
    },
    [rotates, n, mobile],
  );

  // Slow rotation is only used on desktop when no panel is open.
  useEffect(() => {
    if (mobile || !rotates || activeId || hovering) return;
    const t = setInterval(() => shift(1), AUTOPLAY);
    return () => clearInterval(t);
  }, [rotates, activeId, hovering, shift]);

  const chevron = (dir: 1 | -1) => (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 flex-none"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={dir < 0 ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
    </svg>
  );
  const overlayBtn =
    "absolute top-1/2 z-10 flex -translate-y-1/2 items-center gap-1.5 rounded-full border border-white/25 bg-black/55 text-white shadow-lg backdrop-blur-md transition hover:border-white/60 hover:bg-black/70 active:scale-95";

  return (
    <div
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => {
        setHovering(false);
        if (canHover && !mobile) setActiveId(null);
      }}
    >
      <div className="relative">
        <div
          ref={strip}
          className={
            mobile
              ? "flex flex-col gap-2.5"
              : "flex h-[62vh] min-h-[420px] gap-3"
          }
        >
          {shown.map(({ e, idx }) => {
            const on = e.id === activeId;
            const vertical = !on && !mobile;
            const toggle = () => setActiveId(on ? null : e.id);
            return (
              <article
                key={e.id}
                onMouseEnter={() => canHover && !mobile && setActiveId(e.id)}
                onClick={() => (canHover && !mobile ? setActiveId(e.id) : toggle())}
                onKeyDown={(k) =>
                  (k.key === "Enter" || k.key === " ") &&
                  (k.preventDefault(), toggle())
                }
                tabIndex={0}
                role="button"
                aria-label={`${e.title} — ${on ? "collapse" : "expand"}`}
                aria-expanded={on}
                className="group relative cursor-pointer overflow-hidden rounded-2xl outline-none ring-accent/60 focus-visible:ring-2"
                style={
                  mobile
                    ? {
                        height: on ? "min(62vh, 420px)" : 140,
                        transition: "height .6s cubic-bezier(.6,0,.2,1)",
                      }
                    : {
                        flexGrow: on ? 5 : 1,
                        flexBasis: 0,
                        minWidth: 0,
                        transition: "flex-grow .7s cubic-bezier(.6,0,.2,1)",
                      }
                }
              >
                <div
                  className="absolute inset-0 transition-all duration-700"
                  style={{
                    background: e.cover_url
                      ? undefined
                      : artGradient(e.genre, idx * 60 + 3),
                    filter: on
                      ? "brightness(.82) saturate(1.05)"
                      : "brightness(.62) saturate(.9)",
                    transform: on ? "scale(1)" : "scale(1.06)",
                  }}
                >
                  {e.cover_url && (
                    <SmoothImage
                      src={e.cover_url}
                      alt={e.title}
                      sizes="(max-width: 640px) 100vw, 60vw"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="absolute inset-0 bg-gradient-to-b from-black/5 via-black/25 to-black/80 transition-colors duration-500 group-hover:from-black/0" />
                <span
                  className={`absolute left-5 top-4 font-mono text-xs tracking-[.1em] text-white/85 ${mobile && !on ? "hidden" : ""}`}
                >
                  {String(idx + 1).padStart(2, "0")}
                  {on && e.event_date && (
                    <span className="ml-3 text-white/70">
                      {when(e.event_date)}
                    </span>
                  )}
                </span>
                <div
                  className={
                    mobile && !on
                      ? "absolute inset-0 flex items-center gap-3 px-5"
                      : "absolute inset-x-0 bottom-0 p-5"
                  }
                >
                  {mobile && !on && (
                    <span className="flex-none font-mono text-xs tracking-[.1em] text-white/75">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  )}
                  <div
                    className="min-w-0 font-serif text-[#f4efe6] transition-all duration-500"
                    style={{
                      writingMode: vertical ? "vertical-rl" : "horizontal-tb",
                      transform: vertical ? "rotate(180deg)" : "none",
                      fontSize: on
                        ? "clamp(1.5rem,1.1rem + 1.5vw,2.6rem)"
                        : mobile
                          ? "1.15rem"
                          : "clamp(1rem,.9rem + .7vw,1.6rem)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      maxHeight: vertical ? "100%" : undefined,
                    }}
                  >
                    {e.title}
                  </div>
                  <p
                    className={`max-w-[44ch] overflow-hidden text-sm text-white/80 transition-all duration-500 ${mobile && !on ? "hidden" : ""}`}
                    style={{
                      opacity: on ? 1 : 0,
                      maxHeight: on ? 130 : 0,
                      marginTop: on ? ".6rem" : 0,
                    }}
                  >
                    {e.summary}
                  </p>
                  <div
                    className={`overflow-hidden transition-all duration-500 ${mobile && !on ? "hidden" : ""}`}
                    style={{
                      opacity: on ? 1 : 0,
                      maxHeight: on ? 60 : 0,
                      marginTop: on ? "1rem" : 0,
                    }}
                  >
                    <Link
                      href={`/events/${e.slug}`}
                      tabIndex={on ? 0 : -1}
                      onClick={(ev) => ev.stopPropagation()}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-accent px-4 py-2 text-xs font-bold text-onaccent shadow-lg sm:px-5 sm:py-2.5 sm:text-sm transition hover:brightness-110 active:scale-[.97]"
                    >
                      View the photowork <span aria-hidden>→</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {rotates && !mobile && (
          <>
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label="Previous events"
              className={`${overlayBtn} left-3 h-12 w-12 justify-center`}
            >
              {chevron(-1)}
            </button>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label="See more events"
              className={`${overlayBtn} right-3 h-12 px-5`}
            >
              <span className="text-sm font-bold">See more</span>
              {chevron(1)}
            </button>
          </>
        )}
      </div>

      {rotates && mobile && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous events"
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-ink transition active:scale-95"
          >
            {chevron(-1)}
          </button>
          <span className="text-xs text-muted">{n} events</span>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="See more events"
            className="flex h-11 items-center gap-1.5 rounded-full bg-accent px-5 text-sm font-bold text-onaccent transition active:scale-95"
          >
            See more {chevron(1)}
          </button>
        </div>
      )}

      {rotates && (
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
          {events.map((e, k) => {
            const inView = shown.some((s) => s.idx === k);
            return (
              <span
                key={e.id}
                className={`h-1.5 rounded-full transition-all duration-500 ${inView ? "w-5 bg-accent" : "w-1.5"}`}
                style={
                  inView
                    ? undefined
                    : { background: "rgb(var(--c-muted) / .35)" }
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
