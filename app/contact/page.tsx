import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { ContactForm, CopyButton } from "@/components/fx";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Contact — JUSTPS" };
export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

const ICON: Record<string, string> = {
  facebook: "M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H6v4h2v7h4v-7h3l.5-4H12V7.8c0-.5.4-.8.8-.8H15z",
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h.01",
  youtube: "M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9v6l5-3z",
  linkedin: "M4 9h4v11H4zM6 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM10 9h4v1.6c.6-1 1.8-1.8 3.4-1.8 3 0 3.6 2 3.6 4.6V20h-4v-5.6c0-1.3 0-3-1.8-3S13 12.8 13 14.3V20h-3z",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
};

function Glyph({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICON[name]} />
    </svg>
  );
}

const FAQ = [
  ["Do I need a professional camera to join?", "Not at all. Plenty of our members started with a phone. What matters is curiosity — we'll help with the rest through workshops and walks."],
  ["Can non-members join a photowalk?", "Some walks are open to everyone. Follow our pages or message us here and we'll tell you about the next open one."],
  ["Can JUSTPS cover our department's event?", "Often, yes. Write to us at least a week ahead with the date, venue and what kind of coverage you need."],
];

export default async function ContactPage() {
  const { contact } = await getSettings();
  const email = contact.email;
  const phone = contact.phone || "";
  const address = contact.address;
  const hours = contact.hours || "Sun – Thu · 10:00 AM – 5:00 PM";
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("TSC, Jashore University of Science and Technology")}`;
  const socials = (["facebook", "instagram", "youtube", "linkedin"] as const).map((k) => ({ k, url: contact[k] }));

  const card = "filmstrip rounded-2xl border border-line bg-surface/70 p-5 pl-10 transition-colors duration-500 hover:border-accent/40 sm:p-6 sm:pl-12";

  return (
    <>
      <Nav />
      <main className="relative overflow-hidden">
        {/* slow-turning aperture */}
        <svg
          aria-hidden
          viewBox="0 0 200 200"
          className="spin-slow pointer-events-none absolute -right-32 top-10 h-[420px] w-[420px] text-accent opacity-[.07] sm:h-[620px] sm:w-[620px]"
          fill="none"
          stroke="currentColor"
          strokeWidth=".8"
        >
          <circle cx="100" cy="100" r="96" />
          <circle cx="100" cy="100" r="36" />
          {Array.from({ length: 7 }).map((_, k) => {
            const a = (k * 2 * Math.PI) / 7;
            return <line key={k} x1={100 + 36 * Math.cos(a)} y1={100 + 36 * Math.sin(a)} x2={100 + 96 * Math.cos(a + 0.7)} y2={100 + 96 * Math.sin(a + 0.7)} />;
          })}
        </svg>

        <section className="relative mx-auto max-w-site px-5 pb-10 pt-28 sm:px-8 sm:pt-32">
          <Link href="/" className="label !text-muted hover:!text-accent">← Home</Link>
          <span data-reveal="up" className="label mt-6 block">Contact</span>
          <h1 className="mt-3 font-serif text-[clamp(2.6rem,7.5vw,5.6rem)] leading-[.95]">
            <span data-reveal="clip" className="block">Let&apos;s talk,</span>
            <span data-reveal="clip" style={{ transitionDelay: "140ms" }} className="block text-accent">
              in focus.
            </span>
          </h1>
          <p data-reveal="up" className="mt-5 max-w-[52ch] text-muted">
            A question, a collaboration, or an event you&apos;d like us to cover? Drop us a line — we usually reply within a day.
          </p>
          <div data-reveal="up" className="mt-7 flex flex-wrap gap-3">
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-onaccent transition hover:brightness-110"
            >
              <Glyph name="mail" className="h-4 w-4" /> Email us
            </a>
            {contact.facebook && (
              <a
                href={contact.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-6 py-3 text-sm font-bold text-ink transition hover:border-accent hover:text-accent"
              >
                <Glyph name="facebook" className="h-4 w-4" /> Message on Facebook
              </a>
            )}
            <a
              href={maps}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-6 py-3 text-sm font-bold text-ink transition hover:border-accent hover:text-accent"
            >
              <Glyph name="pin" className="h-4 w-4" /> {address}
            </a>
          </div>
        </section>

        <section className="relative mx-auto grid max-w-site gap-8 px-5 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
          <div className="space-y-4">
            <div data-reveal="left" className={card}>
              <div className="flex items-center gap-2 font-mono text-[.6rem] uppercase tracking-[.2em] text-accent">
                <Glyph name="mail" className="h-4 w-4" /> Say hello
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a href={`mailto:${email}`} className="break-all font-serif text-xl transition-colors hover:text-accent sm:text-2xl">
                  {email}
                </a>
                <CopyButton text={email} />
              </div>
            </div>

            {phone && (
              <div data-reveal="left" style={{ transitionDelay: "80ms" }} className={card}>
                <div className="flex items-center gap-2 font-mono text-[.6rem] uppercase tracking-[.2em] text-accent">
                  <Glyph name="phone" className="h-4 w-4" /> Call us
                </div>
                <a href={`tel:${phone.replace(/\s+/g, "")}`} className="mt-3 block font-serif text-xl transition-colors hover:text-accent sm:text-2xl">
                  {phone}
                </a>
              </div>
            )}

            <div data-reveal="left" style={{ transitionDelay: "160ms" }} className={card}>
              <div className="flex items-center gap-2 font-mono text-[.6rem] uppercase tracking-[.2em] text-accent">
                <Glyph name="pin" className="h-4 w-4" /> Find us
              </div>
              <p className="mt-3 text-ink">{address}</p>
              <a
                href={maps}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block font-mono text-[.6rem] uppercase tracking-[.16em] text-muted transition-colors hover:text-accent"
              >
                Open in Maps ↗
              </a>
            </div>

            <div data-reveal="left" style={{ transitionDelay: "240ms" }} className={card}>
              <div className="flex items-center gap-2 font-mono text-[.6rem] uppercase tracking-[.2em] text-accent">
                <Glyph name="clock" className="h-4 w-4" /> Office hours
              </div>
              <p className="mt-3 text-ink">{hours}</p>
            </div>

            <div data-reveal="left" style={{ transitionDelay: "320ms" }} className={card}>
              <div className="font-mono text-[.6rem] uppercase tracking-[.2em] text-accent">Follow the work</div>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {socials.filter(({ url }) => url).map(({ k, url }) =>
                  url ? (
                    <a
                      key={k}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={k}
                      className="grid h-11 w-11 place-items-center rounded-full border border-line text-muted transition-[color,border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-accent hover:text-accent"
                    >
                      <Glyph name={k} />
                    </a>
                  ) : (
                    <span key={k} aria-hidden className="grid h-11 w-11 place-items-center rounded-full border border-line text-dim opacity-50">
                      <Glyph name={k} />
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>

          <div data-reveal="right">
            <ContactForm />
          </div>
        </section>

        <section className="relative mx-auto max-w-site px-5 pb-24 sm:px-8">
          <div data-reveal="up" className="mb-6 flex items-center gap-4">
            <h2 className="label !text-dim">Before you write</h2>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map(([q, a], i) => (
              <details key={q} data-reveal="up" style={{ transitionDelay: `${i * 80}ms` }} className="faq group py-5">
                <summary className="flex items-center justify-between gap-6">
                  <span className="font-serif text-lg transition-colors group-hover:text-accent sm:text-xl">{q}</span>
                  <span className="faq-icon grid h-8 w-8 flex-none place-items-center rounded-full border border-line text-accent transition-transform duration-300">
                    +
                  </span>
                </summary>
                <p className="faq-body mt-3 max-w-[70ch] text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
