import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import JoinForm from "@/components/JoinForm";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Join — JUSTPS" };
export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

const PERKS: [string, string, string][] = [
  ["Workshops", "Learn the craft from working photographers.", "M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"],
  ["Photowalks", "Shoot the city with people who get it.", "M4 8h3l2-3h6l2 3h3v11H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"],
  ["Exhibitions", "Your frames on real gallery walls.", "M8 4h8v4a4 4 0 0 1-8 0zM8 5H5v1a3 3 0 0 0 3 3M16 5h3v1a3 3 0 0 1-3 3M12 12v4M9.5 20h5"],
  ["Community", "The most active creative circle at JUST.", "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 19v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"],
];

function Label({ children }: { children: string }) {
  return (
    <div data-reveal="up" className="mb-3 mt-8 flex items-center gap-3">
      <span className="label">{children}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export default async function JoinPage() {
  const { contact } = await getSettings();
  const fee = contact.fee || "৳150";
  const bkash = contact.bkash || "";
  const STEPS: [string, string][] = [
    ["Apply", "Fill the form — takes about 3 minutes."],
    ["Pay the fee", `${fee} by cash or bKash, noted in the form.`],
    ["Verification", "The committee confirms your details and payment."],
    ["You're in", "Orientation invite + member access. Welcome!"],
  ];

  return (
    <>
      <Nav />
      <main className="mx-auto grid max-w-site gap-10 px-5 pb-24 pt-28 sm:px-8 sm:pt-32 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)] xl:gap-16">
        {/* ---------- left: why / how / see us ---------- */}
        <div>
          <Link href="/" className="label !text-muted hover:!text-accent">← Home</Link>
          <h1 className="mt-6 font-serif text-[clamp(2.4rem,6vw,3.6rem)] uppercase leading-[.92]">
            <span data-reveal="clip" className="block">Join</span>
            <span data-reveal="clip" style={{ transitionDelay: "120ms" }} className="block text-accent">
              JUSTPS
            </span>
          </h1>
          <p data-reveal="up" className="mt-4 max-w-[46ch] text-sm text-muted">
            Step behind the lens and into the legacy. One application, one small fee, and you&apos;re part of JUST&apos;s
            most active creative community.
          </p>

          <Label>Why join us</Label>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
            {PERKS.map(([t, d, icon], i) => (
              <div key={t} data-reveal="up" style={{ transitionDelay: `${i * 80}ms` }}>
                <div className="group flex h-full gap-3 rounded-xl border border-line bg-surface/70 p-3 transition-colors duration-500 hover:border-accent/40">
                  <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-accent/10 text-accent transition-transform duration-500 group-hover:scale-110">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d={icon} />
                    </svg>
                  </span>
                  <div>
                    <div className="font-mono text-[.62rem] uppercase tracking-[.16em] text-ink">{t}</div>
                    <p className="mt-0.5 text-xs text-muted">{d}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Label>How it works</Label>
          <ol className="relative space-y-4 pl-1">
            <span aria-hidden className="absolute bottom-3 left-[15px] top-3 w-px bg-line" />
            {STEPS.map(([t, d], i) => (
              <li key={t} data-reveal="left" style={{ transitionDelay: `${i * 90}ms` }} className="relative flex gap-4">
                <span className="relative z-10 grid h-8 w-8 flex-none place-items-center rounded-full border border-accent bg-bg font-mono text-xs text-accent">
                  {i + 1}
                </span>
                <div className="pt-1">
                  <div className="font-mono text-[.64rem] uppercase tracking-[.16em] text-ink">{t}</div>
                  <p className="mt-0.5 text-xs text-muted">{d}</p>
                </div>
              </li>
            ))}
          </ol>

          <Label>See us in action</Label>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            {[
              ["/events", "Our events", "Workshops, photowalks & exhibitions — all year round.", "Browse events"],
              ["/gallery", "The gallery", "What our members shoot — see the standard you're joining.", "View gallery"],
            ].map(([href, t, d, cta], i) => (
              <div key={href} data-reveal="up" style={{ transitionDelay: `${i * 80}ms` }}>
                <Link href={href} className="group block h-full rounded-xl border border-line bg-surface/70 p-4 transition-[border-color,transform] duration-500 hover:-translate-y-0.5 hover:border-accent/40">
                  <div className="font-mono text-[.62rem] uppercase tracking-[.16em] text-ink">{t}</div>
                  <p className="mt-1 text-xs text-muted">{d}</p>
                  <span className="mt-2.5 inline-flex items-center gap-2 font-mono text-[.58rem] uppercase tracking-[.16em] text-accent">
                    {cta} <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                  </span>
                </Link>
              </div>
            ))}
          </div>

          <div data-reveal="up" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface/70 p-4">
            <div>
              <div className="font-mono text-[.62rem] uppercase tracking-[.16em] text-ink">Questions before applying?</div>
              <p className="mt-0.5 text-xs text-muted">We usually reply within a day.</p>
            </div>
            <Link href="/contact" className="rounded-full border border-line px-5 py-2.5 font-mono text-[.6rem] uppercase tracking-[.16em] text-ink transition-colors hover:border-accent hover:text-accent">
              Contact us
            </Link>
          </div>
        </div>

        {/* ---------- right: application ---------- */}
        <div data-reveal="right" className="lg:order-none">
          <JoinForm fee={fee} bkash={bkash} />
        </div>
      </main>
      <Footer />
    </>
  );
}
