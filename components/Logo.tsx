// The active visitor theme selects the contrasting logo automatically.
export default function Logo({ variant = "mark", className = "" }: { variant?: "mark" | "full"; className?: string }) {
  return (
    <span
      role="img"
      aria-label="JUSTPS — JUST Photographic Society"
      className={`relative inline-block ${variant === "mark" ? "aspect-square" : "aspect-square"} ${className}`}
    >
      <img src="/logo-new.png" alt="" className="logo-image logo-image-light h-full w-full object-contain" />
      <img src="/logo-dark.png" alt="" className="logo-image logo-image-dark absolute inset-0 h-full w-full object-contain" />
    </span>
  );
}
