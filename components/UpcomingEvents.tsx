"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { artGradient } from "@/lib/art";
import type { EventRow } from "@/lib/data";
import { SmoothImage } from "@/components/fx";

/** Events have a date but no time — count down to the start of that day in Bangladesh. */
const startOf = (date: string) => new Date(`${date}T00:00:00+06:00`).getTime();

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    [Math.floor(s / 86400), "Days"],
    [Math.floor((s % 86400) / 3600), "Hrs"],
    [Math.floor((s % 3600) / 60), "Min"],
    [s % 60, "Sec"],
  ] as [number, string][];
}

function Countdown({ date }: { date: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = now === null ? null : startOf(date) - now;
  if (left !== null && left <= 0)
    return <div className="rounded-xl bg-[#7a1c2b] px-4 py-4 text-center text-base font-bold text-[#fbeee6]">Happening today</div>;
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Time left">
      {(left === null ? parts(0) : parts(left)).map(([v, l]) => (
        <div key={l} className="rounded-xl bg-gradient-to-b from-[#8e2233] to-[#5e1520] px-1 py-3 text-center shadow-[0_10px_24px_-14px_rgba(94,21,32,.9)] sm:py-4">
          <div className="font-serif text-2xl tabular-nums leading-none text-[#fbeee6] sm:text-4xl">{left === null ? "--" : String(v).padStart(2, "0")}</div>
          <div className="mt-1.5 text-[.62rem] font-bold uppercase tracking-[.16em] text-[#f1c9cf]">{l}</div>
        </div>
      ))}
    </div>
  );
}

export default function UpcomingEvents({ events }: { events: EventRow[] }) {
  const list = [...events].sort((a, b) => (a.event_date || "").localeCompare(b.event_date || ""));
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:gap-7">
      {list.map((e, i) => {
        const d = new Date(e.event_date!);
        return (
          <div key={e.id} data-reveal="up" style={{ transitionDelay: `${(i % 2) * 120}ms` }}>
            <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,border-color] duration-500 hover:-translate-y-1 hover:border-accent/40">
              <Link href={`/events/${e.slug}`} className="relative block aspect-[16/9] overflow-hidden" style={{ background: e.cover_url ? undefined : artGradient(e.genre, i * 70 + 5) }}>
                {e.cover_url && (
                  <SmoothImage src={e.cover_url} alt={e.title} sizes="(max-width: 1024px) 100vw, 50vw" className="h-full w-full object-cover group-hover:scale-105" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute left-4 top-4 rounded-xl bg-[#7a1c2b]/90 px-4 py-2 text-center text-white backdrop-blur">
                  <div className="text-[.6rem] font-bold uppercase tracking-[.16em]">{d.toLocaleDateString("en-US", { month: "short" })}</div>
                  <div className="font-serif text-3xl leading-none">{String(d.getDate()).padStart(2, "0")}</div>
                </div>
                <span className="absolute right-4 top-4 rounded-full bg-[#7a1c2b] px-3 py-1 text-[.62rem] font-bold uppercase tracking-[.14em] text-[#fbeee6]">Upcoming</span>
              </Link>
              <div className="flex flex-1 flex-col p-5 sm:p-7">
                <h3 className="font-serif text-2xl leading-snug sm:text-3xl">{e.title}</h3>
                {e.summary && <p className="mt-2 line-clamp-2 text-muted">{e.summary}</p>}
                <div className="mt-auto pt-6">
                  <Countdown date={e.event_date!} />
                </div>
              </div>
            </article>
          </div>
        );
      })}
    </div>
  );
}
