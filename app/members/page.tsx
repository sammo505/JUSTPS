import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { MemberDirectory } from "@/components/fx";
import { getMemberDirectory } from "@/lib/data";

export const metadata = { title: "Members — JUSTPS" };
export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

export default async function MembersPage() {
  const members = await getMemberDirectory();

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-site px-5 pb-24 pt-28 sm:px-8 sm:pt-36">
        <Link href="/" className="label !text-muted hover:!text-accent">← Home</Link>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <span data-reveal="up" className="label block">The Society</span>
            <h1 data-reveal="clip" className="mt-3 font-serif text-[clamp(2.8rem,9vw,6.5rem)] leading-[.95]">
              Our members.
            </h1>
          </div>
          <Link
            data-reveal="up"
            href="/join"
            className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-onaccent transition hover:brightness-110"
          >
            Become a member <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
          </Link>
        </div>
        <p data-reveal="up" className="mt-5 max-w-[56ch] text-muted">
          Every approved JUSTPS member — the people behind the frames on our walls and walks.
        </p>

        <div className="mt-10">
          {members.length === 0 ? (
            <div data-reveal="scale" className="rounded-3xl border border-dashed border-line px-6 py-20 text-center">
              <div className="font-serif text-2xl">The roster is being updated.</div>
              <p className="mx-auto mt-3 max-w-[40ch] text-sm text-muted">
                Approved members will appear here. Want to be one of them?
              </p>
              <Link href="/join" className="mt-6 inline-block font-mono text-[.62rem] uppercase tracking-[.18em] text-accent hover:underline">
                Become a Member →
              </Link>
            </div>
          ) : (
            <MemberDirectory members={members} />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
