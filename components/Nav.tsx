"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Logo from "@/components/Logo";

const links = [
  { href: "/events", label: "Events" },
  { href: "/committee", label: "Committee" },
  { href: "/advisors", label: "Advisors" },
  { href: "/achievements", label: "Achievements" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Contact" },
];

export default function Nav() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (h: string) => pathname === h || pathname.startsWith(h + "/");

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-500 ${
        open
          ? "border-line bg-bg shadow-[0_12px_30px_-20px_rgba(0,0,0,.7)]"
          : scrolled
            ? "border-line bg-bg/95 shadow-[0_12px_30px_-20px_rgba(0,0,0,.7)] backdrop-blur-xl"
            : "border-transparent bg-bg/80 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-[80px] max-w-site items-center justify-between px-1 sm:h-[88px] sm:px-8">
        <Link href="/" className="group flex min-w-0 flex-1 -translate-x-1 items-center gap-2 sm:translate-x-0 sm:gap-5 min-[1100px]:flex-none" aria-label="JUSTPS home">
          <Logo className="h-16 w-16 flex-none transition-transform duration-500 group-hover:scale-105 sm:h-20 sm:w-20" />
          <span className="min-w-0 flex flex-col leading-none">
            <span className="font-serif text-2xl tracking-wide text-ink sm:text-[1.65rem]">JUSTPS</span>
            <span className="mt-1.5 max-w-full truncate font-sans text-[.68rem] font-bold uppercase tracking-[.16em] text-muted sm:text-[.72rem] sm:tracking-[.2em]">
              JUST Photographic Society
            </span>
          </span>
        </Link>

        {/* desktop links */}
        <nav className="hidden items-center gap-4 min-[1100px]:flex min-[1100px]:flex-1 min-[1100px]:justify-center xl:gap-7">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`relative whitespace-nowrap py-1 text-sm transition-colors after:absolute after:-bottom-0.5 after:left-0 after:h-px after:w-full after:origin-left after:bg-accent after:transition-transform after:duration-300 hover:text-ink ${
                isActive(l.href) ? "text-ink after:scale-x-100" : "text-muted after:scale-x-0 hover:after:scale-x-100"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-none items-center gap-3">
          <Link
            href="/join"
            className="hidden whitespace-nowrap rounded-full border border-accent px-4 py-2 text-sm font-semibold xl:px-5 text-accent transition-colors duration-300 hover:bg-accent hover:text-onaccent sm:inline-block"
          >
            Become a Member
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={open}
            className="grid h-10 w-10 place-items-center rounded-lg border border-line text-ink min-[1100px]:hidden"
          >
            <span className="relative block h-3.5 w-5">
              <span
                className={`absolute left-0 top-0 h-[1.5px] w-full bg-current transition-transform duration-300 ${
                  open ? "translate-y-[6px] rotate-45" : ""
                }`}
              />
              <span
                className={`absolute left-0 top-[6px] h-[1.5px] w-full bg-current transition-opacity duration-200 ${
                  open ? "opacity-0" : ""
                }`}
              />
              <span
                className={`absolute left-0 top-[12px] h-[1.5px] w-full bg-current transition-transform duration-300 ${
                  open ? "-translate-y-[6px] -rotate-45" : ""
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* mobile / tablet menu */}
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
            className="overflow-hidden border-t border-line min-[1100px]:hidden"
          >
            <div className="flex flex-col gap-1 px-5 py-4 sm:px-8">
              {links.map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.04, duration: 0.3 }}
                >
                  <Link
                    href={l.href}
                    className={`flex items-center justify-between rounded-lg px-3 py-3 text-base transition-colors hover:bg-surface ${
                      isActive(l.href) ? "text-accent" : "text-muted hover:text-ink"
                    }`}
                  >
                    {l.label}
                    <span className="text-dim">→</span>
                  </Link>
                </motion.div>
              ))}
              <Link
                href="/join"
                className="mt-2 rounded-full bg-accent px-5 py-3 text-center text-sm font-semibold text-onaccent"
              >
                Become a Member
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
