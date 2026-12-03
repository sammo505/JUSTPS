import { cache } from "react";
import { createClient as createSupabase } from "@supabase/supabase-js";

// Public, cookie-less client: all reads here are public (RLS).
// Every read skips Next's data cache so an admin change shows on the very next page load.
const supabaseConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const freshFetch: typeof fetch = (input, init) => fetch(input, { ...init, cache: "no-store" });
const createClient = () =>
  createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: freshFetch },
  });

export type EventRow = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  cover_url: string | null;
  event_date: string | null;
  genre?: string;
};
export type EventPhoto = { id: string; image_url: string | null; caption: string | null; genre?: string };
export type CommitteeRow = { id: string; name: string; role: string; photo_url: string | null; year?: number | null; sort_order?: number | null };
export type GalleryRow = { id: string; image_url: string | null; title: string | null; author: string | null; year?: string | null; event?: string | null };
export type AdvisorRow = { id: string; name: string; role: string; dept: string | null; photo_url: string | null };
export type SiteSettings = {
  hero_images: string[];
  about_text: string | null;
  theme: Record<string, string>;
  contact: Record<string, string>;
  stats: Record<string, string>;
};
export type AchievementRow = {
  id: string;
  title: string;
  award: string | null;
  winner: string | null;
  organizer: string | null;
  year: string | null;
  description: string | null;
  image_url: string | null;
};
export type DirectoryMember = {
  id: string;
  full_name: string;
  department: string | null;
  role: string | null;
  photo_url: string | null;
  experience: string | null;
  approved_at: string | null;
};

// ---- sample fallback (used when DB is empty / not configured) ----
const GENRES = ["Architecture", "Nature", "Portrait", "Street", "Macro", "Landscape"];
export const SAMPLE_EVENTS: EventRow[] = [
  { id: "1", slug: "frames-of-just", title: "Frames of JUST", summary: "Our varsity-day photography contest — the whole campus becomes a studio.", cover_url: null, event_date: "2025-03-15", genre: "Architecture" },
  { id: "2", slug: "arannyak-2", title: "Arannyak 2.0", summary: "A nature & wildlife expedition beyond the city.", cover_url: null, event_date: "2025-01-20", genre: "Nature" },
  { id: "3", slug: "orientation", title: "Annual Orientation & Farewell", summary: "Welcoming the new batch and sending off the seniors.", cover_url: null, event_date: "2024-12-05", genre: "Portrait" },
  { id: "4", slug: "photowalk", title: "Photowalk for Enthusiasts", summary: "An open street photowalk through old Jashore.", cover_url: null, event_date: "2024-10-11", genre: "Street" },
  { id: "5", slug: "talent-hunt", title: "Talent Hunt", summary: "Scouting the sharpest new eyes on campus.", cover_url: null, event_date: "2024-08-02", genre: "Macro" },
  { id: "6", slug: "chitro-bichitra", title: "Chitro Bichitra", summary: "Our flagship exhibition of the year's finest frames.", cover_url: null, event_date: "2023-12-20", genre: "Landscape" },
];
export const SAMPLE_COMMITTEE: CommitteeRow[] = [
  { id: "1", name: "Ariq Rahman", role: "President", photo_url: null },
  { id: "2", name: "Sadia Islam", role: "General Secretary", photo_url: null },
  { id: "3", name: "Tanvir Ahmed", role: "VP · Operations", photo_url: null },
  { id: "4", name: "Nusrat Jahan", role: "Creative Lead", photo_url: null },
  { id: "5", name: "Rafiul Karim", role: "Treasurer", photo_url: null },
  { id: "6", name: "Anika Tabassum", role: "Events Head", photo_url: null },
  { id: "7", name: "Shakib Hasan", role: "Publications", photo_url: null },
  { id: "8", name: "Faria Noor", role: "Outreach", photo_url: null },
  { id: "9", name: "Imran Chowdhury", role: "Photowalk Lead", photo_url: null },
  { id: "10", name: "Mehjabin Rao", role: "Web & Media", photo_url: null },
  { id: "11", name: "Sabbir Alam", role: "Logistics", photo_url: null },
  { id: "12", name: "Tania Akter", role: "Community", photo_url: null },
];

function genreFor(i: number) {
  return GENRES[i % GENRES.length];
}

export async function getEvents(): Promise<EventRow[]> {
  if (!supabaseConfigured()) return SAMPLE_EVENTS;
  try {
    const sb = createClient();
    const { data } = await sb.from("events").select("*").order("sort_order");
    if (data && data.length) return data.map((e, i) => ({ ...e, genre: genreFor(i) }));
  } catch {}
  return SAMPLE_EVENTS;
}

export async function getEvent(slug: string): Promise<{ event: EventRow; photos: EventPhoto[] } | null> {
  const events = await getEvents();
  const event = events.find((e) => e.slug === slug);
  if (!event) return null;
  let photos: EventPhoto[] = [];
  if (supabaseConfigured()) {
    try {
      const sb = createClient();
      const { data } = await sb.from("event_photos").select("*").eq("event_id", event.id).order("sort_order");
      if (data) photos = data;
    } catch {}
    // also include gallery frames tagged to this event (single image pool)
    try {
      const sb = createClient();
      const { data } = await sb.from("gallery").select("*").eq("visible", true).ilike("event", event.title);
      if (data && data.length) {
        photos = photos.concat(
          data.map((g: GalleryRow) => ({ id: `g-${g.id}`, image_url: g.image_url, caption: g.title, genre: event.genre })),
        );
      }
    } catch {}
  }
  if (!photos.length) {
    photos = Array.from({ length: 6 }).map((_, i) => ({
      id: `${event.id}-${i}`,
      image_url: null,
      caption: `${event.title} — frame ${String(i + 1).padStart(2, "0")}`,
      genre: event.genre,
    }));
  }
  return { event, photos };
}

export const SAMPLE_ADVISORS: AdvisorRow[] = [
  { id: "a1", name: "Dr. Kamrul Hasan", role: "Chief Advisor", dept: "Dept. of Computer Science & Engineering", photo_url: null },
  { id: "a2", name: "Prof. Shirin Akter", role: "Advisor", dept: "Dept. of Fine Arts & Media", photo_url: null },
  { id: "a3", name: "Dr. Mahfuzur Rahman", role: "Advisor", dept: "Dept. of Physics", photo_url: null },
  { id: "a4", name: "Rownak Jahan", role: "Moderator", dept: "Office of Student Affairs", photo_url: null },
];

export async function getAdvisors(): Promise<AdvisorRow[]> {
  if (!supabaseConfigured()) return SAMPLE_ADVISORS;
  try {
    const sb = createClient();
    const { data } = await sb.from("advisors").select("*").order("sort_order");
    if (data && data.length) return data as AdvisorRow[];
  } catch {}
  return SAMPLE_ADVISORS;
}

// cache(): layout, page and footer all read settings — one query per request.
/** Official contact details — used wherever the admin left a field blank. */
export const CONTACT_DEFAULTS: Record<string, string> = {
  email: "justphotographicsociety@gmail.com",
  address: "TSC, Room 109, JUST",
  facebook: "https://www.facebook.com/share/1He64YqT8T/",
};

function withDefaults(contact: Record<string, string> | null | undefined): Record<string, string> {
  const out = { ...CONTACT_DEFAULTS };
  Object.entries(contact || {}).forEach(([k, v]) => {
    if (typeof v === "string" && v.trim()) out[k] = v.trim();
  });
  return out;
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const empty: SiteSettings = { hero_images: [], about_text: null, theme: {}, contact: withDefaults({}), stats: {} };
  if (!supabaseConfigured()) return empty;
  try {
    const sb = createClient();
    const { data } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
    if (data)
      return {
        hero_images: data.hero_images || [],
        about_text: data.about_text ?? null,
        theme: data.theme || {},
        contact: withDefaults(data.contact),
        stats: data.stats || {},
      };
  } catch {}
  return empty;
});

/** Number of approved members (drives the "Active members" stat). */
/**
 * Everyone in the society, counted once: approved members, every committee member (all sessions),
 * advisors, honorable members and alumni. Drives the "Active members" stat.
 */
export async function getMemberCount(): Promise<number> {
  if (!supabaseConfigured()) return 0;
  try {
    const sb = createClient();
    const [m, c, a] = await Promise.all([
      sb.from("member_directory").select("full_name"),
      sb.from("committee").select("name"),
      sb.from("advisors").select("name"),
    ]);
    const names = new Set<string>();
    const add = (n: unknown) => {
      const k = String(n || "").trim().toLowerCase();
      if (k) names.add(k);
    };
    (m.data || []).forEach((r: { full_name: string }) => add(r.full_name));
    (c.data || []).forEach((r: { name: string }) => add(r.name));
    (a.data || []).forEach((r: { name: string }) => add(r.name));
    return names.size;
  } catch {
    return 0;
  }
}

export async function getAchievements(): Promise<AchievementRow[]> {
  if (!supabaseConfigured()) return [];
  try {
    const sb = createClient();
    const { data } = await sb.from("achievements").select("*").order("sort_order").order("year", { ascending: false });
    return (data as AchievementRow[]) || [];
  } catch {
    return [];
  }
}

/** Approved members, safe columns only (via the member_directory view). */
export async function getMemberDirectory(): Promise<DirectoryMember[]> {
  if (!supabaseConfigured()) return [];
  try {
    const sb = createClient();
    const { data } = await sb.from("member_directory").select("*").order("approved_at", { ascending: false });
    return (data as DirectoryMember[]) || [];
  } catch {
    return [];
  }
}

export async function getCommittee(): Promise<CommitteeRow[]> {
  if (!supabaseConfigured()) return SAMPLE_COMMITTEE;
  try {
    const sb = createClient();
    const { data } = await sb.from("committee").select("*").order("sort_order");
    if (data && data.length) return data;
  } catch {}
  return SAMPLE_COMMITTEE;
}

export async function getGallery(): Promise<GalleryRow[]> {
  if (supabaseConfigured()) {
    try {
      const sb = createClient();
      const { data } = await sb.from("gallery").select("*").eq("visible", true).order("sort_order");
      if (data && data.length) return data;
    } catch {}
  }
  return Array.from({ length: 30 }).map((_, i) => ({
    id: `g${i}`,
    image_url: null,
    title: `Frame ${String(i + 1).padStart(2, "0")}`,
    author: SAMPLE_COMMITTEE[i % SAMPLE_COMMITTEE.length].name,
  }));
}

export type GalleryFrame = { id: string; image_url: string | null; title: string | null; author: string | null; year: string; event: string };

const DEMO_EVENTS = ["Frames of JUST", "Arannyak 2.0", "Photowalk", "Chitro Bichitra", "Talent Hunt", "Orientation"];
const DEMO_YEARS = ["2025", "2024", "2023"];

function demoFrames(): GalleryFrame[] {
  return Array.from({ length: 30 }).map((_, i) => ({
    id: `g${i}`,
    image_url: null,
    title: `Frame ${String(i + 1).padStart(2, "0")}`,
    author: SAMPLE_COMMITTEE[i % SAMPLE_COMMITTEE.length].name,
    year: DEMO_YEARS[i % DEMO_YEARS.length],
    event: DEMO_EVENTS[i % DEMO_EVENTS.length],
  }));
}

/** Sphere = gallery frames flagged in_sphere. Grid = visible gallery frames + event photos kept in_gallery. */
export async function getGalleryView(): Promise<{ sphere: GalleryFrame[]; frames: GalleryFrame[] }> {
  if (!supabaseConfigured()) {
    const demo = demoFrames();
    return { sphere: demo, frames: demo };
  }
  try {
    const sb = createClient();
    const [galR, evR, epR] = await Promise.all([
      sb.from("gallery").select("*").order("sort_order"),
      sb.from("events").select("id,title,event_date"),
      sb.from("event_photos").select("*").order("sort_order"),
    ]);
    const gal = (galR.data as Record<string, unknown>[]) || [];
    const evMap = new Map<string, { title: string; event_date: string | null }>(
      ((evR.data as { id: string; title: string; event_date: string | null }[]) || []).map((e) => [e.id, e]),
    );
    const allEps = (epR.data as Record<string, unknown>[]) || [];
    const eps = allEps.filter((p) => p.in_gallery !== false);
    // gallery rows that copy an event photo exist only for the sphere — keep them out of the grid
    const evUrls = new Set(allEps.map((p) => p.image_url as string));

    const toFrame = (g: Record<string, unknown>): GalleryFrame => ({
      id: String(g.id),
      image_url: (g.image_url as string) ?? null,
      title: (g.title as string) ?? null,
      author: (g.author as string) ?? null,
      year: (g.year as string) || "",
      event: (g.event as string) || "",
    });

    const galleryFrames = gal.filter((g) => g.visible !== false && !evUrls.has(g.image_url as string)).map(toFrame);
    const eventFrames: GalleryFrame[] = eps.map((p) => {
      const e = evMap.get(String(p.event_id));
      const year = e?.event_date ? String(new Date(e.event_date).getFullYear()) : "";
      return {
        id: `ep-${String(p.id)}`,
        image_url: (p.image_url as string) ?? null,
        title: (p.caption as string) || e?.title || "Frame",
        author: null,
        year,
        event: e?.title || "",
      };
    });

    const frames = [...galleryFrames, ...eventFrames];
    const sphere = gal.filter((g) => g.in_sphere !== false && g.image_url).map(toFrame);

    if (!frames.length && !sphere.length) return { sphere: demoFrames(), frames: demoFrames() };
    return { sphere, frames };
  } catch {
    const demo = demoFrames();
    return { sphere: demo, frames: demo };
  }
}
