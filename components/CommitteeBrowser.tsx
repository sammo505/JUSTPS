"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import PersonCard from "@/components/PersonCard";
import type { CommitteeRow } from "@/lib/data";
import { COMMITTEE_ROLES, rowSession, sessionLabel, sessionsIn, sortByRole } from "@/lib/options";

/** Executive body by session — newest first, with a year filter for older committees. */
export default function CommitteeBrowser({ members }: { members: CommitteeRow[] }) {
  const sessions = sessionsIn(members);
  const latest = sessions[0];
  const [year, setYear] = useState(latest);
  const list = sortByRole(
    members.filter((m) => rowSession(m, latest) === year),
    COMMITTEE_ROLES,
  );

  return (
    <div>
      <div className="mt-10 flex flex-wrap items-center gap-3 border-y border-line py-4">
        <span className="label !text-dim">Session</span>
        <div className="relative">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label="Session"
            className="cursor-pointer appearance-none rounded-full border border-accent/50 bg-accent/10 py-2.5 pl-5 pr-11 text-sm font-bold text-ink outline-none transition-colors hover:border-accent focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            {sessions.map((y) => (
              <option key={y} value={y} className="bg-surface text-ink">
                {sessionLabel(y)}
                {y === latest ? " (current)" : ""}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
        <span className="ml-auto text-sm text-muted">{list.length} members</span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={year}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
          className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        >
          {list.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: Math.min(i, 10) * 0.05 }}
            >
              <PersonCard name={m.name} role={m.role} photo={m.photo_url} seed={i * 37 + 3} />
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>
      {list.length === 0 && <p className="mt-8 text-muted">No members added for this session yet.</p>}
    </div>
  );
}
