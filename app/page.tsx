import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Flagship from "@/components/Flagship";
import HomeCommitteePreview from "@/components/HomeCommitteePreview";
import UpcomingEvents from "@/components/UpcomingEvents";
import { CountUp } from "@/components/fx";
import PersonCard from "@/components/PersonCard";
import { getEvents, getCommittee, getSettings, getMemberCount } from "@/lib/data";

export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

const STAT_ICON = {
  members: "M15 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M8.5 7.5a3.5 3.5 0 1 0 0 .01M16 4a4 4 0 0 1 0 7.5M22 19v-1a4 4 0 0 0-3-3.85",
  exhibitions: "M3 5h18v14H3zM3 15l5-4 3.5 2.5L15 11l6 4M8.5 9a1.3 1.3 0 1 0 0-.01",
  workshops: "M3 4h18v12H3zM8 20l4-4 4 4M7 9h6M7 12h10",
  photowalks: "M9 20l2-5 2.5 1.5.5 3.5M7 13l3-1.5 1.8-3.2 2.4 1.3 2.8.3M11 8.5 10 12M12 5a1.5 1.5 0 1 0 0-.01",
};

/** "24" / "24+" set by the admin -> number + optional "+" */
function statValue(v: string | undefined, fallback: number) {
  const n = parseInt(String(v ?? "").replace(/[^\d]/g, ""), 10);
  return { n: Number.isFinite(n) ? n : fallback, s: /\+\s*$/.test(String(v ?? "")) ? "+" : "" };
}


export default async function Home() {
  const [events, committeeAll, settings, memberCount] = await Promise.all([
    getEvents(),
    getCommittee(),
    getSettings(),
    getMemberCount(),
  ]);
  const stats = [
    { n: memberCount, s: "", l: "Active Members", i: STAT_ICON.members },
    { ...statValue(settings.stats.exhibitions, 14), l: "Exhibitions", i: STAT_ICON.exhibitions },
    { ...statValue(settings.stats.workshops, 20), l: "Workshops", i: STAT_ICON.workshops },
    { ...statValue(settings.stats.photowalks, 180), l: "Photowalks Held", i: STAT_ICON.photowalks },
  ];
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter((e) => e.event_date && e.event_date > today);
  const flagshipEvents = events.filter((e) => !e.event_date || e.event_date <= today);

  return (
    <>
      <Nav />
      <main>
        <Hero images={settings.hero_images} />

        {/* ---------- about + stats ---------- */}
        <section id="member" className="mx-auto max-w-site px-5 py-20 sm:px-8 sm:py-28">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <div>
              <span data-reveal="up" className="label block">Who We Are</span>
              <h2 data-reveal="blur" className="mt-4 font-serif text-[clamp(2rem,5vw,3.4rem)] leading-[1.05]">
                A shutter never lies — it only <span className="text-accent">remembers.</span>
              </h2>
            </div>
            <p data-reveal="up" className="whitespace-pre-line text-muted lg:pb-2">
              {settings.about_text ||
                "JUSTPS is the student photographic society of Jashore University of Science & Technology. Founded in 2016 with a handful of borrowed cameras, we've grown into one of the most active creative communities on campus — meeting, walking, shooting and critiquing, turning curiosity about a lens into a lifelong habit of seeing."}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {stats.map((s, k) => (
              <div key={s.l} data-reveal="up" style={{ transitionDelay: `${k * 90}ms` }}>
                <div className="group h-full rounded-2xl border border-line bg-surface/60 p-5 transition-colors duration-500 hover:border-accent/40 hover:bg-surface sm:p-7">
                  <svg
                    viewBox="0 0 24 24"
                    className="mb-5 h-8 w-8 text-accent transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={s.i} />
                  </svg>
                  <div className="font-serif text-4xl sm:text-5xl">
                    <CountUp to={s.n} suffix={s.s} />
                  </div>
                  <div className="label mt-3 !text-muted">{s.l}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- flagship ---------- */}
        <section id="flagship" className="mx-auto max-w-site px-5 pb-20 sm:px-8 sm:pb-28">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span data-reveal="up" className="label block">On Campus</span>
              <h2 data-reveal="clip" className="mt-3 font-serif text-[clamp(2.6rem,7vw,5rem)] leading-[.95]">
                Our flagship <span className="text-accent">events.</span>
              </h2>
            </div>
            <div data-reveal="up" className="flex flex-col items-start gap-3 sm:items-end">
              <p className="max-w-[36ch] text-sm text-muted sm:text-right">
                The moments that define our year.{" "}
                <span className="hidden sm:inline">Hover a panel to expand it — use the arrows to see more events.</span>
                <span className="sm:hidden">Tap a panel to expand it, then tap “View the photowork”.</span>
              </p>
              <Link href="/events" className="font-mono text-xs uppercase tracking-[.14em] text-accent hover:underline">
                All events →
              </Link>
            </div>
          </div>
          <div data-reveal="scale">
            <Flagship events={flagshipEvents} />
          </div>
        </section>

        {/* ---------- upcoming ---------- */}
        {upcoming.length > 0 && (
          <section id="upcoming" className="mx-auto max-w-site px-5 pb-20 sm:px-8 sm:pb-28">
            <div className="mb-8">
              <span data-reveal="up" className="label block">What&apos;s Next</span>
              <h2 data-reveal="clip" className="mt-3 font-serif text-[clamp(2rem,5vw,3.4rem)]">
                Upcoming <span className="text-accent">events.</span>
              </h2>
            </div>
            <UpcomingEvents events={upcoming} />
          </section>
        )}

        {/* ---------- committee preview ---------- */}
        <section id="team" className="mx-auto max-w-site px-5 pb-20 sm:px-8 sm:pb-28">
          <HomeCommitteePreview members={committeeAll} />
        </section>

        {/* ---------- join CTA ---------- */}
        <section className="mx-auto max-w-site px-5 pb-24 sm:px-8">
          <div
            data-reveal="scale"
            className="relative overflow-hidden rounded-3xl border border-line bg-surface px-6 py-14 sm:px-12 sm:py-20"
          >
            <svg
              aria-hidden
              viewBox="0 0 200 200"
              className="spin-slow pointer-events-none absolute -right-16 -top-16 h-72 w-72 text-accent opacity-[.12] sm:h-96 sm:w-96"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <circle cx="100" cy="100" r="96" />
              <circle cx="100" cy="100" r="40" />
              {Array.from({ length: 8 }).map((_, k) => {
                const a = (k * Math.PI) / 4;
                return <line key={k} x1={100 + 40 * Math.cos(a)} y1={100 + 40 * Math.sin(a)} x2={100 + 96 * Math.cos(a + 0.6)} y2={100 + 96 * Math.sin(a + 0.6)} />;
              })}
            </svg>
            <span className="label block">Your next frame starts here</span>
            <h2 className="mt-4 max-w-[18ch] font-serif text-[clamp(2rem,5vw,3.6rem)] leading-[1.05]">
              Pick up a camera. <span className="text-accent">Find your people.</span>
            </h2>
            <p className="mt-4 max-w-[48ch] text-muted">
              Workshops, photowalks, exhibitions and a community that notices the light. Applications take about three minutes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/join"
                className="group inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-onaccent transition hover:brightness-110"
              >
                Become a Member <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
              </Link>
              <Link
                href="/contact"
                className="rounded-full border border-line px-7 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
              >
                Ask us anything
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
