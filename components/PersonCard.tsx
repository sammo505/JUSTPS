import { SmoothImage } from "@/components/fx";
import { artGradient } from "@/lib/art";

const initials = (name: string) =>
  name.replace(/^(Dr\.|Prof\.|Professor)\s*/i, "").split(" ").filter(Boolean).map((x) => x[0]).slice(0, 2).join("");

/** The one people-card used everywhere: photo, then name, then designation underneath. */
export default function PersonCard({
  name,
  role,
  sub,
  photo,
  seed = 0,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
}: {
  name: string;
  role: string;
  sub?: string | null;
  photo: string | null;
  seed?: number;
  sizes?: string;
}) {
  return (
    <article className="group h-full overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,border-color,box-shadow] duration-500 hover:-translate-y-1 hover:border-accent/40 hover:shadow-[0_24px_50px_-30px_rgba(0,0,0,.6)]">
      <div
        className={`relative grid aspect-[4/5] place-items-center overflow-hidden font-serif text-5xl text-white/90 ${photo ? "skel" : ""}`}
        style={{ background: photo ? undefined : artGradient(undefined, seed) }}
      >
        {photo ? (
          <SmoothImage src={photo} alt={name} sizes={sizes} className="h-full w-full object-cover group-hover:scale-105" />
        ) : (
          initials(name)
        )}
      </div>
      <div className="p-4 sm:p-5">
        <div className="break-words font-serif text-lg leading-tight sm:text-xl">{name}</div>
        <div className="mt-1.5 break-words font-mono text-[.66rem] uppercase leading-snug tracking-[.12em] text-accent">{role}</div>
        {sub && <div className="mt-2 line-clamp-2 text-sm text-muted">{sub}</div>}
      </div>
    </article>
  );
}
