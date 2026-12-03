// Shared dropdown options + ordering used by the public pages, the join form and the admin.

export const DEPARTMENTS = [
  "Computer Science & Engineering (CSE)",
  "Electrical & Electronic Engineering (EEE)",
  "Biomedical Engineering (BME)",
  "Chemical Engineering (ChE)",
  "Industrial & Production Engineering (IPE)",
  "Petroleum & Mining Engineering (PME)",
  "Textile Engineering (TE)",
  "Agro Product Processing Technology (APPT)",
  "Microbiology",
  "Fisheries & Marine Bioscience (FMB)",
  "Genetic Engineering & Biotechnology (GEBT)",
  "Pharmacy",
  "Biochemistry & Molecular Biology (BMB)",
  "Environmental Science & Technology (EST)",
  "Nutrition & Food Technology (NFT)",
  "Physical Education & Sports Science (PESS)",
  "Nursing & Health Science",
  "Climate & Disaster Management (CDM)",
  "Physics",
  "Chemistry",
  "Mathematics",
  "English",
  "Accounting & Information Systems (AIS)",
  "Management",
  "Finance & Banking",
  "Marketing",
  "Other",
];

/** Committee positions, most senior first (this order is also the display order). */
export const COMMITTEE_ROLES = [
  "President",
  "Vice President",
  "General Secretary",
  "Joint Secretary",
  "Organizing Secretary",
  "Asst. Organizing Secretary",
  "Treasurer",
  "Asst. Treasurer",
  "Office Secretary",
  "Asst. Office Secretary",
  "Event Coordinator",
  "Asst. Event Coordinator",
  "Head of Creative Team",
  "Head of Public Relation",
  "Asst. Head of Public Relation",
  "Head of Media & Publication",
  "Asst. Head of Media & Publication",
  "Head of Cine-wing",
  "Asst. Head of Cine-wing",
  "Executive Member",
  // Historical roles retained so older committee sessions can be entered and displayed.
  "ICT Secretary",
  "Assistant General Secretary",
  "Planning Secretary",
  "Publicity Secretary",
  "Event Management Secretary",
];

export const HISTORICAL_COMMITTEE_ROLES = [
  "ICT Secretary",
  "Planning Secretary",
  "Publicity Secretary",
  "Event Management Secretary",
  "Assistant General Secretary"
];

/** Senior people who appear in the advisor box: advisors first, then honorable members and alumni. */
export const HONOR_ROLES = ["Honorable Member", "Alumni"];
export const ADVISOR_ROLES = ["Chief Patron", "Patron", "Advisor"];
/** Everyone kept in the advisors table, in display order. */
export const SENIOR_ROLES = [...ADVISOR_ROLES, ...HONOR_ROLES];

export const MEMBER_ROLES = ["Member", ...COMMITTEE_ROLES, ...HONOR_ROLES];

/** Position of a role in its list (unknown roles sort last). */
export function rankRole(role: string | null | undefined, list: string[]): number {
  const r = (role || "").trim().toLowerCase();
  const i = list.findIndex((x) => x.toLowerCase() === r);
  return i === -1 ? list.length + 1 : i;
}

/** Sort people by role seniority, then by the admin's order number. */
export function sortByRole<T extends { role: string; sort_order?: number | null }>(rows: T[], list: string[]): T[] {
  return [...rows].sort((a, b) => rankRole(a.role, list) - rankRole(b.role, list) || (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

/** Committee sessions are stored by their ending year: 2026 → "2025-26". */
export function sessionLabel(year: number | null | undefined): string {
  return year ? `${year - 1}-${String(year).slice(-2)}` : "";
}

/** Every session from the society's founding up to the coming one, newest first. */
export function sessionYears(): number[] {
  const now = new Date();
  const last = now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
  return Array.from({ length: last - 2016 }, (_, i) => last - i);
}

/** Sessions that actually have people in them, newest first (rows without a year count as the newest). */
export function sessionsIn(rows: { year?: number | null }[]): number[] {
  const ys = Array.from(new Set(rows.map((r) => r.year).filter((y): y is number => !!y))).sort((a, b) => b - a);
  if (!ys.length && rows.length) ys.push(sessionYears()[1]);
  return ys;
}

/** The session a row belongs to (rows saved before sessions existed join the newest one). */
export const rowSession = (r: { year?: number | null }, latest: number) => r.year || latest;

/** "2025-26" → 2026 (sessions are stored by their ending year); null if the text isn't a valid session. */
export function parseSession(text: string | null | undefined): number | null {
  const m = /^\s*(\d{4})\s*-\s*(\d{2})\s*$/.exec(text || "");
  if (!m) return null;
  const start = Number(m[1]);
  if (start < 1990 || start > 2200 || (start + 1) % 100 !== Number(m[2])) return null;
  return start + 1;
}
export const SESSION_HINT = "Use the format 2025-26 (start year, a dash, then the last two digits of the next year)";
