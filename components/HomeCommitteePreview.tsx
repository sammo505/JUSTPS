"use client";

import Link from "next/link";
import { useState } from "react";
import PersonCard from "@/components/PersonCard";
import type { CommitteeRow } from "@/lib/data";
import { COMMITTEE_ROLES, rowSession, sessionLabel, sessionsIn, sortByRole } from "@/lib/options";

export default function HomeCommitteePreview({ members }: { members: CommitteeRow[] }) {
  const sessions = sessionsIn(members);
  const latest = sessions[0];
  const [year, setYear] = useState(latest);
  const committee = sortByRole(
    members.filter((member) => rowSession(member, latest) === year),
    COMMITTEE_ROLES,
  ).slice(0, 8);

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span data-reveal="up" className="label block">Session {sessionLabel(year)}</span>
          <h2 data-reveal="clip" className="mt-3 font-serif text-[clamp(2.6rem,7vw,5rem)] leading-[.95]">
            Executive <span className="text-accent">Body.</span>
          </h2>
        </div>
        <Link href="/committee" className="font-mono text-xs uppercase tracking-[.12em] text-accent hover:underline">
          See all →
        </Link>
      </div>
      <div className="mb-8 flex flex-wrap items-center gap-3 border-y border-line py-4">
        <span className="label !text-dim">Session</span>
        <div className="relative">
          <select
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
            aria-label="Session"
            className="cursor-pointer appearance-none rounded-full border border-accent/50 bg-accent/10 py-2.5 pl-5 pr-11 text-sm font-bold text-ink outline-none transition-colors hover:border-accent focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            {sessions.map((session) => (
              <option key={session} value={session} className="bg-surface text-ink">
                {sessionLabel(session)}{session === latest ? " (current)" : ""}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        {committee.map((member, index) => (
          <div key={member.id} data-reveal="up" style={{ transitionDelay: `${(index % 4) * 90}ms` }}>
            <PersonCard name={member.name} role={member.role} photo={member.photo_url} seed={index * 40 + 9} />
          </div>
        ))}
      </div>
    </>
  );
}