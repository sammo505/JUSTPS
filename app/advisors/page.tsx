import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import PersonCard from "@/components/PersonCard";
import { getAdvisors } from "@/lib/data";
import { HONOR_ROLES, SENIOR_ROLES, sortByRole } from "@/lib/options";

export const metadata = { title: "Advisors — JUSTPS" };
export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

export default async function AdvisorsPage() {
  const all = sortByRole(await getAdvisors(), SENIOR_ROLES);
  const advisors = all.filter((a) => !HONOR_ROLES.includes(a.role));
  const grid = (list: typeof all, offset = 0) => (
    <div className="mx-auto mt-12 grid max-w-[1280px] grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-6 lg:gap-8">
      {list.map((a, i) => (
        <div key={a.id} data-reveal="up" style={{ transitionDelay: `${(i % 3) * 110}ms` }}>
          <PersonCard name={a.name} role={a.role} sub={a.dept} photo={a.photo_url} seed={(i + offset) * 53 + 11} sizes="(max-width: 1024px) 50vw, 33vw" />
        </div>
      ))}
    </div>
  );

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-site px-5 pb-24 pt-28 sm:px-8 sm:pt-36">
        <Link href="/" className="label !text-muted hover:!text-accent">← Home</Link>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <span data-reveal="up" className="label block">With Gratitude</span>
            <h1 data-reveal="clip" className="mt-3 font-serif text-[clamp(2.8rem,9vw,6.5rem)] leading-[.95]">
              Our advisors.
            </h1>
          </div>
          <Link
            data-reveal="up"
            href="/committee"
            className="rounded-full border border-line px-5 py-2.5 font-mono text-[.62rem] uppercase tracking-[.14em] text-accent transition-colors hover:border-accent"
          >
            Meet the committee →
          </Link>
        </div>
        <p data-reveal="up" className="mt-5 max-w-[56ch] text-muted">
          The patrons and faculty advisors who guide JUSTPS — lending their experience and their trust to keep the society
          steady, year after year.
        </p>

        {grid(advisors)}
        {/* honorable members & alumni are listed in the admin only */}
      </main>
      <Footer />
    </>
  );
}
