"use client";
import { useMemo, useState, type CSSProperties } from "react";
import { Lightbox, SmoothImage } from "./fx";

export type Frame = { src: string; title: string; author?: string; year: string; event: string };

export default function GalleryGrid({
  images,
  ink = "#1a1512",
  muted = "#8a7f6c",
}: {
  images: Frame[];
  ink?: string;
  muted?: string;
}) {
  const [event, setEvent] = useState("All");
  const [year, setYear] = useState("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  // blank tags = "general" frames — they only show under "All", never as their own chip
  const events = useMemo(() => ["All", ...Array.from(new Set(images.map((i) => i.event).filter(Boolean)))], [images]);
  const years = useMemo(
    () => ["All", ...Array.from(new Set(images.map((i) => i.year).filter(Boolean))).sort((a, b) => b.localeCompare(a))],
    [images],
  );

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return images.filter(
      (im) =>
        (event === "All" || im.event === event) &&
        (year === "All" || im.year === year) &&
        (!needle || im.title.toLowerCase().includes(needle) || (im.author || "").toLowerCase().includes(needle)),
    );
  }, [images, event, year, q]);

  const soft = `color-mix(in srgb, ${muted} 32%, transparent)`;
  const chipCls =
    "whitespace-nowrap rounded-full border px-3.5 py-1.5 font-mono text-[.6rem] uppercase tracking-[.12em] transition-colors duration-300";
  const chipStyle = (active: boolean): CSSProperties =>
    active
      ? { borderColor: "rgb(var(--c-accent))", background: "rgb(var(--c-accent))", color: "rgb(var(--c-on-accent))" }
      : { borderColor: soft, color: muted };

  return (
    <>
      {/* filter bar */}
      <div className="mt-6 flex flex-col gap-4 border-y py-5" style={{ borderColor: soft }}>
        {[
          { label: "Event", list: events, value: event, set: setEvent },
          { label: "Year", list: years, value: year, set: setYear },
        ].map((row) =>
          row.list.length > 1 ? (
            <div key={row.label} className="flex items-center gap-2">
              <span className="w-12 flex-none font-mono text-[.6rem] uppercase tracking-[.16em]" style={{ color: muted }}>
                {row.label}
              </span>
              <div className="no-scrollbar -mr-5 flex gap-2 overflow-x-auto pr-5 sm:mr-0 sm:flex-wrap sm:pr-0">
                {row.list.map((v) => (
                  <button key={v} onClick={() => row.set(v)} className={chipCls} style={chipStyle(row.value === v)}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ) : null,
        )}
        <div className="flex items-center gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by photographer or title…"
            className="w-full max-w-sm rounded-full border bg-surface px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-dim focus:border-accent"
            style={{ borderColor: soft }}
          />
          <span className="whitespace-nowrap font-mono text-[.6rem] uppercase tracking-[.14em]" style={{ color: muted }}>
            {shown.length} frame{shown.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-12 text-center font-mono text-xs uppercase tracking-[.18em]" style={{ color: muted }}>
          No frames match those filters.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {shown.map((im, k) => (
            <div key={`${im.src}-${k}`} data-reveal="up" style={{ transitionDelay: `${(k % 4) * 70}ms` }}>
              <button onClick={() => setOpen(k)} className="group block w-full text-left">
                <div className="skel relative aspect-[4/5] overflow-hidden rounded-xl sm:aspect-[4/3]">
                  <SmoothImage src={im.src} alt={im.title} sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw" className="h-full w-full object-cover group-hover:scale-[1.06]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  {im.event && (
                    <span className="absolute left-2 top-2 max-w-[85%] truncate rounded-full bg-black/55 px-2.5 py-1 font-mono text-[.5rem] uppercase tracking-[.12em] text-white backdrop-blur sm:text-[.55rem]">
                      {im.event}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-2 px-0.5 pt-2.5">
                  <span className="truncate font-display text-sm sm:text-base" style={{ color: ink }}>
                    {im.title}
                  </span>
                  {im.author && (
                    <span className="hidden truncate font-mono text-[.55rem] uppercase tracking-[.1em] sm:inline" style={{ color: muted }}>
                      {im.author}
                    </span>
                  )}
                </div>
              </button>
            </div>
          ))}
        </div>
      )}

      <Lightbox
        items={shown.map((s) => ({
          src: s.src,
          title: [s.title, s.author].filter(Boolean).join(" · "),
          meta: [s.event, s.year].filter(Boolean).join(" · "),
        }))}
        index={open}
        onClose={() => setOpen(null)}
        onIndex={setOpen}
      />
    </>
  );
}
