import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import GalleryStream from "@/components/GalleryStream";
import GalleryGrid from "@/components/GalleryGrid";
import { getGalleryView } from "@/lib/data";
import { artDataURI } from "@/lib/art";

export const metadata = { title: "Gallery — JUSTPS" };
export const dynamic = "force-dynamic"; // always the latest data — admin changes show on the next refresh

export default async function GalleryPage() {
  const { sphere, frames } = await getGalleryView();

  const sphereImages = sphere.map((f, i) => ({
    image: f.image_url || artDataURI(i * 53 + 5),
    link: f.image_url || "",
  }));
  const gridFrames = frames.map((f, i) => ({
    src: f.image_url || artDataURI(i * 53 + 5),
    title: f.title || "Untitled",
    author: f.author || undefined,
    event: f.event || "",
    year: f.year || "",
  }));

  return (
    <>
      <Nav />
      <main className="bg-bg2 text-ink">
        {/* 3D sphere gallery */}
        <section
          className="relative h-[100svh] min-h-[560px] overflow-hidden bg-bg text-ink"
        >
          {/* sphere fills the panel; offsets keep every frame clear of the nav + hint */}
          {/* phones: the sphere starts below the title so frames never cover it */}
          <div className="absolute inset-x-0 bottom-[7%] top-[230px] sm:top-[84px]">
            <GalleryStream images={sphereImages} />
          </div>

          {/* header floats on top; pointer events pass through to the sphere */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-5 pt-24 sm:px-8">
            <Link
              href="/"
              className="pointer-events-auto font-mono text-xs uppercase tracking-[.28em] opacity-60 transition-opacity hover:opacity-100"
            >
              ← Home
            </Link>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="fadeup font-mono text-xs uppercase tracking-[.28em] text-accent">Featured</span>
                <h1 className="fadeup mt-2 font-display text-[clamp(2.2rem,7vw,4.2rem)] leading-none" style={{ animationDelay: ".1s" }}>
                  The gallery.
                </h1>
              </div>
              <p className="fadeup hidden max-w-[40ch] text-sm opacity-70 sm:block" style={{ animationDelay: ".2s" }}>
                Our members&apos; frames on a slow-turning sphere — drag to spin · click a frame to open it full-size.
              </p>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 text-center font-mono text-[.6rem] uppercase tracking-[.22em] opacity-60">
            <span className="sm:hidden">Drag to spin · </span>Scroll for the full gallery ↓
          </div>
        </section>

        {/* full grid + filters */}
        <section className="mx-auto max-w-site px-4 pb-24 pt-14 sm:px-8 sm:pt-16">
          <h2 data-reveal="clip" className="font-display text-[clamp(2rem,6vw,3.4rem)]">
            All frames.
          </h2>
          <GalleryGrid images={gridFrames} ink="rgb(var(--c-ink))" muted="rgb(var(--c-muted))" />
        </section>
      </main>
      <Footer />
    </>
  );
}
