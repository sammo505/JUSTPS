"use client";
import { useMemo, useState } from "react";

export type Photo = {
  id: string;
  src: string;
  title: string;
  author?: string;
  description?: string;
  category?: string;
};

/** Faithful port of the UIUPC gallery UX: event filter bar -> responsive
 *  CSS-grid of photos with hover overlay -> pagination -> click lightbox. */
export default function PhotoGallery({ photos, filters }: { photos: Photo[]; filters: string[] }) {
  const [active, setActive] = useState("All");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Photo | null>(null);
  const per = 12;

  const filtered = useMemo(
    () => (active === "All" ? photos : photos.filter((p) => p.category === active)),
    [active, photos]
  );
  const pages = Math.max(1, Math.ceil(filtered.length / per));
  const current = filtered.slice((page - 1) * per, page * per);
  const choose = (f: string) => {
    setActive(f);
    setPage(1);
  };

  const chip = (on: boolean) =>
    `rounded-full border px-4 py-1.5 font-mono text-[.7rem] uppercase tracking-[.12em] transition ${
      on ? "border-accent bg-accent text-onaccent" : "border-line text-muted hover:text-ink"
    }`;

  return (
    <>
      <div className="mb-8 flex flex-wrap gap-2">
        {["All", ...filters].map((f) => (
          <button key={f} onClick={() => choose(f)} className={chip(active === f)}>
            {f}
          </button>
        ))}
      </div>

      <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
        {current.map((p) => (
          <button
            key={p.id}
            onClick={() => setOpen(p)}
            className="group relative overflow-hidden rounded-xl border border-line bg-surface text-left shadow-lg transition hover:-translate-y-1"
            aria-label={p.title}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.title} className="h-[250px] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/85 to-transparent p-4 transition-transform duration-300 group-hover:translate-y-0">
              <div className="font-display text-lg text-ink">{p.title}</div>
              {p.author && <div className="mt-0.5 text-xs text-muted">By {p.author}</div>}
            </div>
            {p.category && (
              <span className="absolute left-3 top-3 rounded bg-black/50 px-2 py-0.5 font-mono text-[.55rem] uppercase tracking-[.14em] text-ink backdrop-blur">
                {p.category}
              </span>
            )}
          </button>
        ))}
      </div>

      {current.length === 0 && <p className="mt-8 text-muted">No photos in this category yet.</p>}

      {pages > 1 && (
        <div className="mt-12 flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-full border border-line px-4 py-1.5 text-sm text-muted transition hover:text-ink disabled:opacity-40"
            >
              Previous
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={`h-9 w-9 rounded-full border text-sm transition ${
                  page === n ? "border-accent bg-accent text-onaccent" : "border-line text-muted hover:text-ink"
                }`}
              >
                {n}
              </button>
            ))}
            <button
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              disabled={page === pages}
              className="rounded-full border border-line px-4 py-1.5 text-sm text-muted transition hover:text-ink disabled:opacity-40"
            >
              Next
            </button>
          </div>
          <div className="font-mono text-[.62rem] uppercase tracking-[.1em] text-dim">
            Showing {(page - 1) * per + 1}–{Math.min(page * per, filtered.length)} of {filtered.length}
          </div>
        </div>
      )}

      {open && (
        <div
          onClick={() => setOpen(null)}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/88 p-6 backdrop-blur-sm"
        >
          <div className="max-w-3xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.src} alt={open.title} className="max-h-[72vh] w-full rounded-lg border border-line object-contain" />
            <div className="mt-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl">{open.title}</h3>
                {open.author && <p className="text-sm text-muted">By {open.author}</p>}
                {open.description && <p className="mt-2 max-w-[60ch] text-sm text-muted">{open.description}</p>}
              </div>
              <button
                onClick={() => setOpen(null)}
                aria-label="Close"
                className="grid h-10 w-10 flex-none place-items-center rounded-full border border-line text-ink transition hover:border-accent hover:text-accent"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
