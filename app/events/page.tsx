import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import Flagship from "@/components/Flagship";
import UpcomingEvents from "@/components/UpcomingEvents";
import { getEvents } from "@/lib/data";

export const metadata = { title: "Events — JUSTPS" };
export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh


export default async function EventsPage() {
  const events = await getEvents();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter((e) => e.event_date && e.event_date > today);
  const flagship = events.filter((e) => !e.event_date || e.event_date <= today);

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-site px-5 pb-24 pt-28 sm:px-8 sm:pt-36">
        <Link href="/" className="label !text-muted hover:!text-accent">← Home</Link>
        <span data-reveal="up" className="label mt-8 block">The Calendar</span>
        <h1 data-reveal="clip" className="mt-3 font-serif text-[clamp(3rem,10vw,7rem)] leading-[.95]">
          Events.
        </h1>
        <p data-reveal="up" className="mt-5 max-w-[52ch] text-muted">
          Everything on the JUSTPS calendar — what&apos;s coming up, and the flagship moments that define our year.
        </p>

        {upcoming.length > 0 && (
          <section className="mt-16">
            <h2 data-reveal="up" className="label !text-dim">Upcoming</h2>
            <UpcomingEvents events={upcoming} />
          </section>
        )}

        <section className="mt-16">
          <h2 data-reveal="clip" className="font-serif text-[clamp(2rem,5vw,3.4rem)]">
            Our flagship <span className="text-accent">events.</span>
          </h2>
          <p data-reveal="up" className="mt-2 text-sm text-muted">
            <span className="hidden sm:inline">Hover a panel to expand it — use the arrows to see more events.</span>
            <span className="sm:hidden">Tap a panel to expand it, then tap “View the photowork”.</span>
          </p>
          {flagship.length === 0 ? (
            <p className="mt-6 text-muted">No past events yet — check back soon.</p>
          ) : (
            <div data-reveal="scale" className="mt-5">
              <Flagship events={flagship} />
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
