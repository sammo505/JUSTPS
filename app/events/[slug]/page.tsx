import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { PhotoWall, SmoothImage } from "@/components/fx";
import { getEvent } from "@/lib/data";
import { artGradient } from "@/lib/art";

export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

export default async function EventPage({ params }: { params: { slug: string } }) {
  const data = await getEvent(params.slug);
  if (!data) notFound();
  const { event, photos } = data;
  const date = event.event_date
    ? new Date(event.event_date).toLocaleDateString("en-GB", { day: "numeric", year: "numeric", month: "long" })
    : null;
  const upcoming = !!event.event_date && event.event_date > new Date().toISOString().slice(0, 10);

  return (
    <>
      <Nav />
      <main className="pb-24">
        {/* cover */}
        <section className="relative flex min-h-[62svh] items-end overflow-hidden sm:min-h-[70svh]">
          <div
            className={`absolute inset-0 ${event.cover_url ? "skel" : ""}`}
            style={{ background: event.cover_url ? undefined : artGradient(event.genre, 7) }}
          >
            {event.cover_url && <SmoothImage src={event.cover_url} alt={event.title} eager sizes="100vw" className="h-full w-full object-cover" />}
          </div>
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-10"
            style={{ background: "linear-gradient(0deg, rgb(var(--c-bg)) 0%, rgb(var(--c-bg) / 0) 100%)" }}
          />
          <div className="relative z-10 mx-auto w-full max-w-site px-5 pb-16 pt-32 sm:px-8 sm:pb-20">
            <Link href="/events" className="font-mono text-[.66rem] uppercase tracking-[.28em] text-white/70 transition-colors hover:text-accent">
              ← All events
            </Link>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-white/25 bg-black/30 px-3 py-1 font-mono text-[.58rem] uppercase tracking-[.16em] text-accent backdrop-blur">
                {upcoming ? "Upcoming" : "Photowork"}
              </span>
              {date && <span className="font-mono text-[.62rem] uppercase tracking-[.16em] text-white/70">{date}</span>}
            </div>
            <h1 className="fadeup mt-4 max-w-[18ch] font-serif text-[clamp(2.4rem,7vw,5.6rem)] leading-[1] text-[#f4efe6]">
              {event.title}
            </h1>
            {event.summary && (
              <p className="fadeup mt-4 max-w-[60ch] text-[#ddd4c5]" style={{ animationDelay: ".15s" }}>
                {event.summary}
              </p>
            )}
          </div>
        </section>

        {/* photowork */}
        <section className="mx-auto mt-10 max-w-site px-5 sm:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 data-reveal="up" className="label !text-dim">
              {photos.some((p) => p.image_url) ? `${photos.filter((p) => p.image_url).length} frames` : "Frames coming soon"}
            </h2>
            {photos.some((p) => p.image_url) && (
              <span data-reveal="up" className="hidden font-mono text-[.6rem] uppercase tracking-[.16em] text-dim sm:block">
                Click any frame to view · ← → to browse
              </span>
            )}
          </div>
          <PhotoWall
            photos={photos.map((p, i) => ({
              id: p.id,
              src: p.image_url,
              caption: p.caption,
              bg: p.image_url ? undefined : artGradient(p.genre, i * 44 + 11),
            }))}
          />
        </section>
      </main>
      <Footer />
    </>
  );
}
