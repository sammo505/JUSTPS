import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { SmoothImage } from "@/components/fx";
import { getAchievements, type AchievementRow } from "@/lib/data";
import { artGradient } from "@/lib/art";

export const metadata = { title: "Achievements — JUSTPS" };
export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

function Trophy({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={`draw ${className}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M38 22h44v24a22 22 0 0 1-44 0z" />
      <path d="M38 28H24v6a16 16 0 0 0 16 16" />
      <path d="M82 28h14v6a16 16 0 0 1-16 16" />
      <path d="M60 68v14" />
      <path d="M46 96h28l-3-14H49z" />
      <path d="M40 104h40" />
      <path d="M54 36l6-6 6 6-6 6z" />
    </svg>
  );
}

export default async function AchievementsPage() {
  const items = await getAchievements();
  const groups = new Map<string, AchievementRow[]>();
  items.forEach((a) => {
    const y = a.year?.trim() || "Earlier";
    groups.set(y, [...(groups.get(y) || []), a]);
  });
  const years = Array.from(groups.keys()).sort((a, b) => (a === "Earlier" ? 1 : b === "Earlier" ? -1 : b.localeCompare(a)));
  const numericYears = years.filter((y) => /^\d{4}$/.test(y));

  const Row = ({ k, v, icon }: { k: string; v: string | null; icon: string }) =>
    v ? (
      <div className="flex items-start gap-2.5 text-sm">
        <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 flex-none text-accent" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d={icon} />
        </svg>
        <span className="w-[5.2rem] flex-none text-dim">{k}</span>
        <span className="min-w-0 font-bold text-ink">{v}</span>
      </div>
    ) : null;

  return (
    <>
      <Nav />
      <main className="relative overflow-hidden pb-24">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 rounded-full opacity-[.10] blur-3xl"
          style={{ background: "radial-gradient(closest-side, rgb(var(--c-accent)), transparent)" }}
        />

        {/* header */}
        <section className="relative mx-auto max-w-site px-5 pt-28 sm:px-8 sm:pt-32">
          <Link href="/" className="label !text-muted hover:!text-accent">← Home</Link>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-8">
            <div className="flex items-end gap-5">
              <Trophy className="hidden h-24 w-24 flex-none text-accent sm:block" />
              <div>
                <span data-reveal="up" className="label block">Achievements</span>
                <h1 data-reveal="clip" className="mt-2 font-serif text-[clamp(2.6rem,7vw,5rem)] leading-[.95]">
                  Hall of <span className="text-accent">frames.</span>
                </h1>
                <p data-reveal="up" className="mt-3 max-w-[50ch] text-muted">
                  Awards and honours earned by JUSTPS members — the moments our shutters made the university proud.
                </p>
              </div>
            </div>
            {items.length > 0 && (
              <div data-reveal="up" className="flex gap-3">
                <div className="rounded-2xl border border-line bg-surface/70 px-5 py-3">
                  <div className="font-serif text-3xl text-ink">{items.length}</div>
                  <div className="label mt-0.5 !text-muted">Awards</div>
                </div>
                {numericYears.length > 0 && (
                  <div className="rounded-2xl border border-line bg-surface/70 px-5 py-3">
                    <div className="font-serif text-3xl text-ink">
                      {numericYears.length > 1 ? `${numericYears[numericYears.length - 1]}–${numericYears[0].slice(2)}` : numericYears[0]}
                    </div>
                    <div className="label mt-0.5 !text-muted">Years</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {items.length === 0 ? (
          <section className="relative mx-auto mt-12 max-w-site px-5 sm:px-8">
            <div data-reveal="scale" className="flex flex-col items-center rounded-[2rem] border border-dashed border-line px-6 py-16 text-center">
              <Trophy className="h-20 w-20 text-accent" />
              <div className="mt-5 font-serif text-2xl">Our trophy shelf is being polished.</div>
              <p className="mt-2 max-w-[44ch] text-muted">Achievements will appear here as soon as the committee adds them.</p>
            </div>
          </section>
        ) : (
          <section className="relative mx-auto mt-12 max-w-site space-y-12 px-5 sm:px-8">
            {years.map((year) => (
              <div key={year}>
                <div data-reveal="left" className="mb-5 flex items-center gap-4">
                  <span className="font-serif text-[clamp(2rem,4.5vw,3rem)] leading-none text-transparent" style={{ WebkitTextStroke: "1.4px rgb(var(--c-accent))" }}>
                    {year}
                  </span>
                  <span className="h-px flex-1 bg-line" />
                  <span className="label !text-muted">
                    {groups.get(year)!.length} {groups.get(year)!.length === 1 ? "award" : "awards"}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                  {groups.get(year)!.map((a, i) => (
                    <article key={a.id} data-reveal="up" style={{ transitionDelay: `${(i % 3) * 100}ms` }}>
                      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[border-color,transform,box-shadow] duration-500 hover:-translate-y-1 hover:border-accent/50 hover:shadow-[0_24px_50px_-30px_rgba(0,0,0,.6)]">
                        <div
                          className={`relative aspect-[4/3] overflow-hidden ${a.image_url ? "skel" : ""}`}
                          style={{ background: a.image_url ? undefined : artGradient(undefined, i * 71 + year.length * 13) }}
                        >
                          {a.image_url ? (
                            <SmoothImage src={a.image_url} alt={a.title} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105" />
                          ) : (
                            <div className="grid h-full place-items-center">
                              <Trophy className="h-16 w-16 text-white/70" />
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
                          {a.award && (
                            <span className="shine absolute left-3 top-3 inline-flex max-w-[85%] items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[.7rem] font-extrabold uppercase tracking-[.12em] text-onaccent shadow-lg">
                              <svg viewBox="0 0 24 24" className="h-3 w-3 flex-none" fill="currentColor" aria-hidden>
                                <path d="M12 2l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 16.9 6.1 20l1.2-6.5L2.5 8.9 9.1 8z" />
                              </svg>
                              <span className="truncate">{a.award}</span>
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col p-5">
                          <h2 className="font-serif text-xl leading-snug">{a.title}</h2>
                          <div className="mt-3 space-y-1.5 border-t border-line pt-3">
                            <Row k="Winner" v={a.winner} icon="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />
                            <Row k="Prize" v={a.award} icon="M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M8.5 21h7M9 17h6" />
                            <Row k="Organizer" v={a.organizer} icon="M4 21V9l8-5 8 5v12M9 21v-6h6v6" />
                          </div>
                          {a.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">{a.description}</p>}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
