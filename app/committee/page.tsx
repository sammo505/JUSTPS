import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import CommitteeBrowser from "@/components/CommitteeBrowser";
import { getCommittee } from "@/lib/data";

export const metadata = { title: "Committee — JUSTPS" };
export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

export default async function CommitteePage() {
  const members = await getCommittee();

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-site px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
        <Link href="/" className="label !text-muted hover:!text-accent">← Home</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div>
            <span data-reveal="up" className="label block">The Committee</span>
            <h1 data-reveal="clip" className="mt-3 font-serif text-[clamp(2.8rem,9vw,6.5rem)] leading-[.95]">
              Executive <span className="text-accent">Body.</span>
            </h1>
          </div>
          <Link
            data-reveal="up"
            href="/advisors"
            className="rounded-full border border-line px-5 py-2.5 font-mono text-[.62rem] uppercase tracking-[.14em] text-accent transition-colors hover:border-accent"
          >
            Meet the advisors →
          </Link>
        </div>
        <p data-reveal="up" className="mt-5 max-w-[56ch] text-muted">
          Elected each session by the membership to keep the shutters clicking. Pick a session to see earlier committees.
        </p>
        <CommitteeBrowser members={members} />
      </main>
      <Footer />
    </>
  );
}
