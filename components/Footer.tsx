import Link from "next/link";
import { getSettings } from "@/lib/data";
import Logo from "@/components/Logo";

const EXPLORE: [string, string][] = [
  ["/events", "Events"],
  ["/committee", "Committee"],
  ["/advisors", "Advisors"],
  ["/achievements", "Achievements"],
  ["/gallery", "Gallery"],
  ["/contact", "Contact"],
];

const DEVELOPERS = [
  {
    name: "Rakib Hasan Shihab",
    fb: "https://www.facebook.com/share/19nFjMMefZ/",
    lines: ["President, Executive Committee 2025-26", "Dept. of CSE, JUST"],
  },
  {
    name: "Mehedi Hasan Sammo",
    fb: "https://www.facebook.com/share/1B2JnYzVuA/",
    lines: ["Dept. of CSE, JUST"],
  },
];

export default async function Footer() {
  const { contact } = await getSettings();
  const email = contact.email;
  const address = contact.address;
  const socials = (
    [
      ["Facebook", contact.facebook],
      ["Instagram", contact.instagram],
      ["YouTube", contact.youtube],
      ["LinkedIn", contact.linkedin],
    ] as [string, string | undefined][]
  ).filter(([, url]) => !!url);

  return (
    <footer className="relative overflow-hidden border-t border-line bg-bg2 px-5 pb-10 pt-16 sm:px-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-[.07] blur-3xl"
        style={{ background: "rgb(var(--c-accent))" }}
      />
      <div className="relative mx-auto grid max-w-site gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div data-reveal="up">
          <Logo variant="full" className="w-40 text-ink" />
          <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-muted">
            JUST Photographic Society. Framing the unseen, one shutter at a time.
          </p>
          <Link
            href="/join"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-onaccent transition hover:brightness-110"
          >
            Become a member <span aria-hidden>→</span>
          </Link>
        </div>

        <div data-reveal="up" style={{ transitionDelay: "80ms" }}>
          <h4 className="label mb-4 !text-dim">Explore</h4>
          {EXPLORE.map(([h, t]) => (
            <Link key={h} href={h} className="group flex items-center gap-2 py-1.5 text-sm text-muted transition-colors hover:text-accent">
              <span className="h-px w-0 bg-accent transition-all duration-300 group-hover:w-3" />
              {t}
            </Link>
          ))}
        </div>

        <div data-reveal="up" style={{ transitionDelay: "160ms" }}>
          <h4 className="label mb-4 !text-dim">Connect</h4>
          {socials.length ? (
            socials.map(([label, url]) => (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1.5 text-sm text-muted transition-colors hover:text-accent"
              >
                {label} ↗
              </a>
            ))
          ) : (
            <p className="text-sm text-muted">Follow us on social media — links coming soon.</p>
          )}
        </div>

        <div data-reveal="up" style={{ transitionDelay: "240ms" }}>
          <h4 className="label mb-4 !text-dim">Reach us</h4>
          <p className="text-sm leading-relaxed text-muted">{address}</p>
          <a href={`mailto:${email}`} className="mt-2 block break-all text-sm text-ink transition-colors hover:text-accent">
            {email}
          </a>
          {contact.phone && (
            <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="mt-1 block text-sm text-muted hover:text-accent">
              {contact.phone}
            </a>
          )}
          <Link href="/admin" className="mt-4 inline-block text-xs text-dim transition-colors hover:text-accent">
            Admin →
          </Link>
        </div>
      </div>
      {/* credits */}
      <div className="relative mx-auto mt-12 max-w-site border-t border-line pt-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="label !text-dim">Developed by</div>
            <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:gap-16">
              {DEVELOPERS.map((d) => (
                <div key={d.name}>
                  <a
                    href={d.fb}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${d.name} on Facebook`}
                    className="group inline-flex items-center gap-1 font-serif text-lg font-bold text-accent underline decoration-accent/40 decoration-2 underline-offset-4 transition-colors hover:decoration-accent"
                  >
                    {d.name}
                    <span aria-hidden className="text-sm transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                      ↗
                    </span>
                  </a>
                  {d.lines.map((l) => (
                    <div key={l} className="mt-0.5 text-sm text-muted">
                      {l}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1 text-sm text-dim lg:items-end lg:pt-1 lg:text-right">
            <span>© {new Date().getFullYear()} JUSTPS — JUST Photographic Society</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
