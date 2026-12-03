"use client";
// Shared client-side building blocks: smooth images, reveals, lightbox, theme switcher, forms.
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ALL_THEME_PROPS, DEFAULT_THEME, THEMES, THEME_KEY, type ThemeId } from "@/lib/themes";
import { optimized, srcSetFor } from "@/lib/img";
import { artGradient, hashSeed } from "@/lib/art";
import { createClient } from "@/lib/supabase/client";

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

/* ============================== SmoothImage ============================== */
/** Lazy image that fades/settles in once decoded. Put `skel` on the parent for a shimmer placeholder. */
export function SmoothImage({
  src,
  alt = "",
  className = "",
  eager = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
}: {
  src: string;
  alt?: string;
  className?: string;
  eager?: boolean;
  sizes?: string;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [raw, setRaw] = useState(false); // fall back to the original if the optimizer fails
  useEffect(() => {
    setRaw(false);
    const img = ref.current;
    setLoaded(!!img && img.complete && img.naturalWidth > 0);
  }, [src]);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={raw ? src : optimized(src, 1080)}
      srcSet={raw ? undefined : srcSetFor(src)}
      sizes={sizes}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => (raw ? setLoaded(true) : setRaw(true))}
      className={`img-fade ${loaded ? "is-loaded" : ""} ${className}`}
    />
  );
}

/* ================================ CountUp ================================ */
export function CountUp({ to, suffix = "", duration = 1600 }: { to: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(to);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / duration);
          setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);
  return (
    <span ref={ref}>
      {val}
      {suffix}
    </span>
  );
}

/* ============================ RevealObserver ============================ */
/** Adds `.is-in` to every `[data-reveal]` element as it scrolls into view (see globals.css). */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // a fully clipped element never "intersects" (Chrome applies its own clip-path),
    // so clip reveals are watched through their parent instead
    const waiting = new Map<Element, HTMLElement[]>();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            (waiting.get(e.target) || []).forEach((el) => el.classList.add("is-in"));
            waiting.delete(e.target);
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 },
    );
    let queued = false;
    const scan = () => {
      queued = false;
      document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)").forEach((el) => {
        if (reduce) return el.classList.add("is-in");
        const target = el.dataset.reveal === "clip" && el.parentElement ? el.parentElement : el;
        const list = waiting.get(target);
        if (list) {
          if (!list.includes(el)) list.push(el);
        } else {
          waiting.set(target, [el]);
          io.observe(target);
        }
      });
    };
    const queue = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(scan);
      }
    };
    scan();
    const mo = new MutationObserver(queue);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);
  return null;
}

/* ================================ Lightbox ================================ */
export type LightItem = { src: string; title?: string; meta?: string };

export function Lightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: LightItem[];
  index: number | null;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const touchX = useRef<number | null>(null);
  const swiped = useRef(false);
  useEffect(() => setMounted(true), []);

  const open = index !== null && index >= 0 && index < items.length;
  const go = useCallback(
    (d: number) => {
      if (index === null || !items.length) return;
      onIndex((index + d + items.length) % items.length);
    },
    [index, items.length, onIndex],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, go]);

  if (!mounted) return null;
  const item = open ? items[index as number] : null;

  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div
          key="lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => {
            if (swiped.current) {
              swiped.current = false;
              return;
            }
            onClose();
          }}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 50) {
              swiped.current = true;
              go(dx < 0 ? 1 : -1);
            }
          }}
        >
          <AnimatePresence mode="wait">
            <motion.figure
              key={index}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="flex max-h-full max-w-full flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={optimized(item.src, 1920, 80)}
                alt={item.title || ""}
                className="max-h-[80vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
              />
              {(item.title || item.meta) && (
                <figcaption className="mt-3 flex w-full flex-wrap items-center justify-between gap-3 font-mono text-[.62rem] uppercase tracking-[.14em] text-white/70">
                  <span>{item.title}</span>
                  <span>{item.meta}</span>
                </figcaption>
              )}
            </motion.figure>
          </AnimatePresence>

          {items.length > 1 && (
            <>
              <button
                aria-label="Previous"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 text-white/80 transition hover:bg-white/10 sm:grid"
              >
                ‹
              </button>
              <button
                aria-label="Next"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 text-white/80 transition hover:bg-white/10 sm:grid"
              >
                ›
              </button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-[.62rem] tracking-[.2em] text-white/60">
                {(index as number) + 1} / {items.length}
              </div>
            </>
          )}
          <button
            aria-label="Close"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/25 text-white/80 transition hover:bg-white/10"
          >
            ✕
          </button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ============================== Themes ============================== */
/** Apply one of the 4 preset looks site-wide (vars on <body>) and remember it for this visitor. */
export function applyTheme(id: ThemeId) {
  const root = document.documentElement;
  const body = document.body;
  root.classList.add("theme-switching");
  ALL_THEME_PROPS.forEach((p) => body.style.removeProperty(p));
  const def = THEMES.find((t) => t.id === id);
  if (def) Object.entries(def.vars).forEach(([k, v]) => body.style.setProperty(k, v));
  if (id === DEFAULT_THEME) body.removeAttribute("data-theme");
  else body.setAttribute("data-theme", id);
  try {
    if (id === DEFAULT_THEME) localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, id);
  } catch {}
  window.dispatchEvent(new CustomEvent("justps:theme", { detail: id }));
  window.setTimeout(() => root.classList.remove("theme-switching"), 600);
}

/** The 4 colour swatches shown on the home page. */
export function ThemeSwatches({ className = "" }: { className?: string }) {
  const [active, setActive] = useState<ThemeId>(DEFAULT_THEME);
  useEffect(() => {
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t && THEMES.some((x) => x.id === t)) setActive(t as ThemeId);
    } catch {}
    const sync = (e: Event) => setActive((e as CustomEvent<ThemeId>).detail);
    window.addEventListener("justps:theme", sync);
    return () => window.removeEventListener("justps:theme", sync);
  }, []);
  const current = THEMES.find((t) => t.id === active);

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-[.16em] text-[#f4efe6]/75">
        Look · <span className="text-[#f4efe6]">{current?.name}</span>
      </span>
      <div className="flex gap-2.5">
        {THEMES.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              applyTheme(t.id);
              setActive(t.id);
            }}
            aria-label={`${t.name} colour theme`}
            aria-pressed={active === t.id}
            className={`group relative h-9 w-9 rounded-full p-[3px] transition-transform duration-300 hover:scale-110 ${
              active === t.id ? "ring-2 ring-[#f4efe6]" : "ring-1 ring-white/35"
            }`}
          >
            <span className="relative block h-full w-full overflow-hidden rounded-full" style={{ background: t.swatch[0] }}>
              <span className="absolute inset-y-0 right-0 w-1/2" style={{ background: t.swatch[1] }} />
              <span
                className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-300 group-hover:scale-125"
                style={{ background: t.swatch[2] }}
              />
            </span>
            <span className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-black/85 px-2 py-1 text-[.68rem] font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:block">
              {t.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* =============================== CopyButton =============================== */
export function CopyButton({ text, className = "" }: { text: string; className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1600);
        } catch {}
      }}
      className={`rounded-full border border-line px-3 py-1 font-mono text-[.6rem] uppercase tracking-[.14em] text-muted transition-colors hover:border-accent hover:text-accent ${className}`}
    >
      {ok ? "Copied ✓" : "Copy"}
    </button>
  );
}

/* =============================== ContactForm =============================== */
function Floating({
  name,
  label,
  type = "text",
  required,
  textarea,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  textarea?: boolean;
}) {
  const base =
    "peer w-full resize-none border-b border-line bg-transparent pb-2.5 pt-6 text-[.95rem] text-ink outline-none placeholder-transparent";
  return (
    <label className="relative block">
      {textarea ? (
        <textarea name={name} required={required} rows={5} placeholder=" " className={base} />
      ) : (
        <input name={name} type={type} required={required} placeholder=" " className={base} />
      )}
      <span className="pointer-events-none absolute left-0 top-6 text-sm text-muted transition-all duration-300 peer-focus:top-0 peer-focus:font-mono peer-focus:text-[.6rem] peer-focus:uppercase peer-focus:tracking-[.18em] peer-focus:text-accent peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:font-mono peer-[:not(:placeholder-shown)]:text-[.6rem] peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[.18em]">
        {label}
        {required ? " *" : ""}
      </span>
      <span className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-500 peer-focus:scale-x-100" />
    </label>
  );
}

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("company")) {
      setState("sent"); // honeypot: silently accept bots
      return;
    }
    setState("sending");
    try {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        const sb = createClient();
        const { error } = await sb.from("contact_messages").insert({
          name: String(f.get("name") || "").trim(),
          email: String(f.get("email") || "").trim(),
          subject: String(f.get("subject") || "").trim() || null,
          message: String(f.get("message") || "").trim(),
        });
        if (error) throw error;
      }
      form.reset();
      setState("sent");
    } catch (e) {
      setErr((e as { message?: string })?.message || "Something went wrong — please try again.");
      setState("error");
    }
  }

  return (
    <div className="viewfinder overflow-hidden rounded-3xl border border-line bg-surface p-7 shadow-[0_40px_80px_-40px_rgba(0,0,0,.6)] sm:p-10">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-3xl sm:text-4xl">Send a note.</h2>
        <span className="flex items-center gap-2 font-mono text-[.6rem] uppercase tracking-[.2em] text-muted">
          <span className="rec-dot h-2 w-2 rounded-full bg-red-500" /> Rec
        </span>
      </div>

      <AnimatePresence mode="wait">
        {state === "sent" ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="flex flex-col items-center py-14 text-center"
          >
            <svg viewBox="0 0 64 64" className="h-20 w-20 text-accent" fill="none" stroke="currentColor" strokeWidth="2.5">
              <motion.circle cx="32" cy="32" r="28" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7 }} />
              <motion.path
                d="M20 33l8 8 16-17"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: 0.55 }}
              />
            </svg>
            <h3 className="mt-6 font-serif text-2xl">Message received.</h3>
            <p className="mt-2 max-w-[34ch] text-sm text-muted">Thanks for reaching out — someone from the committee will get back to you soon.</p>
            <button onClick={() => setState("idle")} className="mt-8 font-mono text-[.62rem] uppercase tracking-[.18em] text-accent hover:underline">
              Send another →
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={submit}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-8 flex flex-col gap-7"
          >
            <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <div className="grid gap-7 sm:grid-cols-2">
              <Floating name="name" label="Full name" required />
              <Floating name="email" label="Email address" type="email" required />
            </div>
            <Floating name="subject" label="What's this about?" />
            <Floating name="message" label="Your message" required textarea />
            {state === "error" && <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{err}</p>}
            <button
              type="submit"
              disabled={state === "sending"}
              className="group mt-2 inline-flex items-center justify-center gap-3 self-start rounded-full bg-accent px-8 py-3.5 font-mono text-[.66rem] font-semibold uppercase tracking-[.2em] text-onaccent transition hover:brightness-110 active:scale-[.98] disabled:opacity-60"
            >
              {state === "sending" ? "Sending…" : "Send message"}
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================= MemberDirectory ============================= */
type DirMember = {
  id: string;
  full_name: string;
  department: string | null;
  role: string | null;
  photo_url: string | null;
  approved_at: string | null;
};

export function MemberDirectory({ members }: { members: DirMember[] }) {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All");
  const depts = useMemo(
    () => ["All", ...Array.from(new Set(members.map((m) => m.department).filter(Boolean) as string[])).sort()],
    [members],
  );
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return members.filter(
      (m) =>
        (dept === "All" || m.department === dept) &&
        (!n || m.full_name.toLowerCase().includes(n) || (m.department || "").toLowerCase().includes(n)),
    );
  }, [members, q, dept]);

  return (
    <>
      <div className="flex flex-col gap-4 border-y border-line py-5 sm:flex-row sm:items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or department…"
          className="w-full rounded-full border border-line bg-surface px-5 py-2.5 text-sm text-ink outline-none transition placeholder:text-dim focus:border-accent sm:max-w-sm"
        />
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
          {depts.map((d) => (
            <button
              key={d}
              onClick={() => setDept(d)}
              className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 font-mono text-[.6rem] uppercase tracking-[.12em] transition-colors ${
                dept === d ? "border-accent bg-accent text-onaccent" : "border-line text-muted hover:border-accent hover:text-ink"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
        <span className="font-mono text-[.6rem] uppercase tracking-[.14em] text-dim sm:ml-auto">{shown.length} members</span>
      </div>

      {shown.length === 0 ? (
        <p className="py-16 text-center font-mono text-xs uppercase tracking-[.18em] text-muted">No members match that search.</p>
      ) : (
        <motion.div layout className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          <AnimatePresence mode="popLayout">
            {shown.map((m, i) => (
              <motion.article
                layout
                key={m.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.45, delay: Math.min(i, 12) * 0.03, ease: EASE }}
                className="group overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <div className="skel relative aspect-[4/5] overflow-hidden">
                  {m.photo_url ? (
                    <SmoothImage src={m.photo_url} alt={m.full_name} sizes="(max-width: 640px) 50vw, 20vw" className="h-full w-full object-cover group-hover:scale-105" />
                  ) : (
                    <div
                      className="grid h-full w-full place-items-center font-serif text-4xl text-white/90"
                      style={{ background: artGradient(undefined, hashSeed(m.full_name)) }}
                    >
                      {m.full_name
                        .split(" ")
                        .map((x) => x[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                  )}
                  {m.role && m.role !== "Member" && (
                    <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[.55rem] uppercase tracking-[.12em] text-accent backdrop-blur">
                      {m.role}
                    </span>
                  )}
                </div>
                <div className="p-3 sm:p-4">
                  <div className="truncate font-serif text-base sm:text-lg">{m.full_name}</div>
                  <div className="mt-0.5 truncate text-xs text-muted">{m.department || "JUSTPS member"}</div>
                  {m.approved_at && (
                    <div className="mt-2 font-mono text-[.55rem] uppercase tracking-[.14em] text-dim">
                      Since {new Date(m.approved_at).getFullYear()}
                    </div>
                  )}
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </>
  );
}

/* ================================ PhotoWall ================================ */
/** Event photowork grid with lightbox. First frame is featured wide. */
export function PhotoWall({
  photos,
}: {
  photos: { id: string; src: string | null; caption?: string | null; bg?: string }[];
}) {
  const [idx, setIdx] = useState<number | null>(null);
  const items = useMemo(
    () => photos.filter((p) => p.src).map((p) => ({ src: p.src as string, title: p.caption || undefined })),
    [photos],
  );
  let li = -1;
  return (
    <>
      <div className="grid grid-flow-dense grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3">
        {photos.map((p, i) => {
          const lightIndex = p.src ? ++li : -1;
          return (
            <div
              key={p.id}
              data-reveal="up"
              style={{ transitionDelay: `${Math.min(i, 8) * 70}ms` }}
              className={i === 0 ? "col-span-2 aspect-[16/10]" : "aspect-[4/3]"}
            >
              <button
                type="button"
                disabled={!p.src}
                onClick={() => p.src && setIdx(lightIndex)}
                aria-label={p.caption || "Open photo"}
                className={`group relative block h-full w-full overflow-hidden rounded-xl ${p.src ? "skel cursor-zoom-in" : ""}`}
                style={p.src ? undefined : { background: p.bg }}
              >
                {p.src && <SmoothImage src={p.src} alt={p.caption || ""} sizes={i === 0 ? "(max-width: 768px) 100vw, 66vw" : "(max-width: 768px) 50vw, 33vw"} className="h-full w-full object-cover group-hover:scale-[1.04]" />}
                {p.caption && (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-left font-mono text-[.58rem] uppercase tracking-[.12em] text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    {p.caption}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
      <Lightbox items={items} index={idx} onClose={() => setIdx(null)} onIndex={setIdx} />
    </>
  );
}
