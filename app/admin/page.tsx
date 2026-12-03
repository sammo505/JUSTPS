"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { AnimatePresence, motion } from "framer-motion";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createClient } from "@/lib/supabase/client";
import { uploadImage } from "@/lib/compress";
import { thumb } from "@/lib/img";
import {
  ADVISOR_ROLES,
  COMMITTEE_ROLES,
  HISTORICAL_COMMITTEE_ROLES,
  DEPARTMENTS,
  HONOR_ROLES,
  MEMBER_ROLES,
  SENIOR_ROLES,
  sortByRole,
  rowSession,
  sessionLabel,
  sessionYears,
  sessionsIn,
  parseSession,
  SESSION_HINT,
} from "@/lib/options";
import Logo from "@/components/Logo";

/* =============================== types =============================== */
type Status = "pending" | "approved" | "rejected";
type Member = {
  id: string;
  full_name: string;
  email: string;
  department: string | null;
  session: string | null;
  phone: string | null;
  interest: string | null;
  program?: string | null;
  bio: string | null;
  photo_url: string | null;
  role: string | null;
  status: Status;
  created_at: string;
  approved_at: string | null;
  student_id?: string | null;
  experience?: string | null;
  blood_group?: string | null;
  facebook?: string | null;
  motivation?: string | null;
  payment_method?: string | null;
  payment_ref?: string | null;
};
type Ev = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  cover_url: string | null;
  event_date: string | null;
  sort_order: number | null;
};
type EvPhoto = {
  id: string;
  event_id: string;
  image_url: string | null;
  caption: string | null;
  sort_order: number | null;
  in_gallery?: boolean;
  created_at?: string;
};
type Person = {
  id: string;
  name: string;
  role: string;
  photo_url: string | null;
  sort_order: number | null;
  dept?: string | null;
  year?: number | null;
  created_at?: string;
};
type Gal = {
  id: string;
  image_url: string | null;
  title: string | null;
  author: string | null;
  year: string | null;
  event: string | null;
  sort_order: number | null;
  visible: boolean;
  in_sphere?: boolean;
};
type Message = {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
};
type Settings = {
  id: number;
  hero_images: string[];
  about_text: string | null;
  theme: Record<string, string>;
  contact: Record<string, string>;
  stats: Record<string, string>;
};
type Achievement = {
  id: string;
  title: string;
  award: string | null;
  winner: string | null;
  organizer: string | null;
  year: string | null;
  description: string | null;
  image_url: string | null;
  sort_order: number | null;
};
type Toast = { id: number; kind: "ok" | "err"; text: string };
type Result = { error?: { message: string } | null } | undefined | void;

type Section =
  | "overview"
  | "applications"
  | "members"
  | "messages"
  | "committee"
  | "advisors"
  | "events"
  | "gallery"
  | "achievements"
  | "site";

/* ============================= constants ============================= */
const NAV: { id: Section; label: string; icon: string; group: string }[] = [
  { id: "overview", label: "Overview", icon: "grid", group: "Dashboard" },
  { id: "applications", label: "Applications", icon: "inbox", group: "People" },
  { id: "members", label: "Members", icon: "users", group: "People" },
  { id: "messages", label: "Messages", icon: "mail", group: "People" },
  { id: "committee", label: "Committee", icon: "badge", group: "People" },
  { id: "advisors", label: "Advisors", icon: "person", group: "People" },
  { id: "events", label: "Events", icon: "calendar", group: "Content" },
  { id: "gallery", label: "Gallery", icon: "image", group: "Content" },
  {
    id: "achievements",
    label: "Achievements",
    icon: "trophy",
    group: "Content",
  },
  { id: "site", label: "Home & contact", icon: "home", group: "Settings" },
];
const GROUPS = ["Dashboard", "People", "Content", "Settings"];

/** "Cash · paid to Rafi" / "bKash · 9A7B6C" */
/** Honours / Masters / PhD — stored in "program" (or "interest" before upgrade_v3.sql ran). */
function programOf(m: { program?: string | null; interest?: string | null }) {
  return (
    m.program ||
    (["Honours", "Masters", "PhD"].includes(m.interest || "")
      ? m.interest
      : null)
  );
}

function payLabel(m: {
  payment_method?: string | null;
  payment_ref?: string | null;
}) {
  if (!m.payment_method) return null;
  const cash = m.payment_method !== "bkash";
  return `${cash ? "Cash" : "bKash"}${m.payment_ref ? (cash ? ` · paid to ${m.payment_ref}` : ` · ${m.payment_ref}`) : ""}`;
}

const META: Record<Section, { title: string; desc: string }> = {
  overview: { title: "Overview", desc: "What needs your attention today." },
  applications: {
    title: "Applications",
    desc: "Review membership applications. Approving adds them to Members and the public Members page.",
  },
  members: {
    title: "Members",
    desc: "Every approved member with full details — search, edit roles, export.",
  },
  messages: { title: "Messages", desc: "Notes sent from the Contact page." },
  committee: {
    title: "Committee",
    desc: "Names, roles and photos shown on the Committee page. Lower order number = shown first.",
  },
  advisors: {
    title: "Advisors",
    desc: "Faculty advisors shown on the Advisors page.",
  },
  events: {
    title: "Events",
    desc: "Create events, set covers and upload photowork. Future dates show as Upcoming, past dates become Flagship.",
  },
  gallery: {
    title: "Gallery",
    desc: "Frames for the 3D sphere and the All-frames grid.",
  },
  achievements: {
    title: "Achievements",
    desc: "Awards and honours shown on the Achievements page, grouped by year.",
  },
  site: {
    title: "Home & contact",
    desc: "Hero slideshow, home page numbers, about text, contact details, social links and membership fee.",
  },
};

const ICONS: Record<string, string> = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  inbox: "M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z",
  users:
    "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 19v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  badge:
    "M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  calendar: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
  image: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01",
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  palette:
    "M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-.5-.3-.9-.3-1.4 0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5zM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01M17 11h.01",
  zap: "M13 2L4 14h7l-1 8 9-12h-7z",
  logout: "M15 17l5-5-5-5M20 12H9M11 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6",
  external:
    "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  menu: "M3 7h18M3 12h18M3 17h18",
  x: "M6 6l12 12M18 6L6 18",
  check: "M5 12l5 5L20 7",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  upload: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  globe:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  eyeoff:
    "M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.5 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1",
  chevron: "M9 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  grip: "M8 6h2M14 6h2M8 12h2M14 12h2M8 18h2M14 18h2",
  download: "M12 4v12M7 11l5 5 5-5M4 20h16",
  reply: "M9 14L4 9l5-5M4 9h11a5 5 0 0 1 5 5v6",
  trophy:
    "M8 4h8v5a4 4 0 0 1-8 0zM8 5H5v1a3 3 0 0 0 3 3M16 5h3v1a3 3 0 0 1-3 3M12 13v4M9 21h6M10 21l.5-4h3l.5 4",
};

const configured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

/* =========================== small helpers =========================== */
function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={ICONS[name] || ""} />
    </svg>
  );
}

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

const input =
  "w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink outline-none transition placeholder:text-dim focus:border-accent focus:ring-2 focus:ring-accent/15";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-onaccent transition hover:brightness-110 active:scale-[.98] disabled:opacity-50";
const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-ink";
const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-full border border-red-400/40 px-4 py-2 text-sm text-red-300 transition-colors hover:bg-red-500/10";
const btnOk =
  "inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500/90 px-5 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400";

function Panel({
  title,
  hint,
  action,
  children,
  className = "",
}: {
  title?: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-line bg-surface/70 p-4 sm:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h3 className="font-serif text-lg">{title}</h3>}
            {hint && (
              <p className="mt-1 max-w-[72ch] text-xs leading-relaxed text-muted">
                {hint}
              </p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function Drop({
  label,
  hint,
  multiple,
  compact,
  onFiles,
}: {
  label: string;
  hint?: string;
  multiple?: boolean;
  compact?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const fs = Array.from(e.dataTransfer.files || []).filter((f) =>
          f.type.startsWith("image/"),
        );
        if (fs.length) onFiles(multiple ? fs : fs.slice(0, 1));
      }}
      className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-colors ${
        compact ? "px-3 py-2.5 text-xs" : "flex-col px-4 py-7 text-sm"
      } ${over ? "border-accent bg-accent/10 text-ink" : "border-line text-muted hover:border-accent/60 hover:text-ink"}`}
    >
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          const fs = Array.from(e.target.files || []);
          if (fs.length) onFiles(fs);
          e.currentTarget.value = "";
        }}
      />
      <Icon
        name="upload"
        className={compact ? "h-4 w-4" : "h-6 w-6 text-accent"}
      />
      <span>{label}</span>
      {hint && !compact && <span className="text-xs text-dim">{hint}</span>}
    </label>
  );
}

/** Dropdown; keeps an existing value that isn't in the list so nothing is lost. */
function Sel({
  options,
  current,
  disabledOptions = [],
  placeholder,
  labelFor,
  className = "",
  ...rest
}: {
  options: string[];
  current?: string | null;
  disabledOptions?: string[];
  placeholder?: string;
  labelFor?: (o: string) => string;
  className?: string;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className">) {
  const list =
    current && !options.includes(current) ? [current, ...options] : options;
  return (
    <select {...rest} className={`${input} cursor-pointer ${className}`}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {list.map((o) => (
        <option key={o} value={o} disabled={disabledOptions.includes(o)}>
          {labelFor ? labelFor(o) : o}
        </option>
      ))}
    </select>
  );
}

/** Fill in → "Create" → a summary appears with separate Edit / Confirm buttons → Confirm saves. */
function ConfirmForm({
  noun,
  cta = "Create",
  className = "",
  onConfirm,
  children,
}: {
  noun: string;
  cta?: string;
  className?: string;
  onConfirm: (f: FormData, form: HTMLFormElement) => Promise<void>;
  children: ReactNode;
}) {
  const [pending, setPending] = useState<{
    data: FormData;
    form: HTMLFormElement;
    rows: [string, string][];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const rows: [string, string][] = [];
        form
          .querySelectorAll<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
          >("[name]")
          .forEach((el) => {
            const label = (
              el.getAttribute("aria-label") ||
              el.getAttribute("placeholder") ||
              el.name
            ).replace(/\s*[*(].*$/, "");
            const v =
              el instanceof HTMLInputElement && el.type === "file"
                ? el.files?.[0]?.name || ""
                : el instanceof HTMLSelectElement
                  ? (el.value
                      ? el.selectedOptions[0]?.text || el.value
                      : ""
                    ).trim()
                  : el.value.trim();
            if (v) rows.push([label, v]);
          });
        setPending({ data: new FormData(form), form, rows });
      }}
    >
      <fieldset
        disabled={!!pending || saving}
        className={`${className} transition-opacity disabled:opacity-60`}
      >
        {children}
      </fieldset>
      <div className="mt-5 border-t border-line pt-4">
        <AnimatePresence mode="wait" initial={false}>
          {pending ? (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-3 rounded-xl border border-accent/40 bg-accent/10 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-ink">
                  Save this {noun}?
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  {pending.rows.map(([l, v]) => (
                    <span key={l} className="max-w-full truncate">
                      <span className="text-dim">{l}:</span> {v}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-none gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setPending(null)}
                  className={btnGhost}
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await onConfirm(pending.data, pending.form);
                    } finally {
                      setSaving(false);
                      setPending(null);
                    }
                  }}
                  className={btnOk}
                >
                  <Icon name="check" /> {saving ? "Saving…" : "Confirm"}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="cta"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex justify-end"
            >
              <button type="submit" className={btnPrimary}>
                <Icon name="plus" /> {cta}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}

/** Pick photos → preview them → "Confirm upload" sends them. */
function StagedDrop({
  label,
  hint,
  onUpload,
}: {
  label: string;
  hint?: string;
  onUpload: (files: File[]) => Promise<void>;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const u = files.map((f) => URL.createObjectURL(f));
    setUrls(u);
    return () => u.forEach((x) => URL.revokeObjectURL(x));
  }, [files]);
  return (
    <div>
      <Drop
        multiple
        label={label}
        hint={hint}
        onFiles={(fs) => setFiles((p) => [...p, ...fs])}
      />
      <AnimatePresence initial={false}>
        {files.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-xl border border-accent/40 bg-accent/5 p-3">
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                {urls.map((u, i) => (
                  <div
                    key={u}
                    className="relative aspect-square overflow-hidden rounded-lg bg-bg"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={u}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        setFiles((p) => p.filter((_, k) => k !== i))
                      }
                      className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-white"
                      aria-label="Remove"
                    >
                      <Icon name="x" className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-ink">
                  {files.length} photo{files.length > 1 ? "s" : ""} ready —
                  confirm to upload
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setFiles([])}
                    className={btnGhost}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      try {
                        await onUpload(files);
                        setFiles([]);
                      } finally {
                        setSaving(false);
                      }
                    }}
                    className={btnOk}
                  >
                    <Icon name="check" />{" "}
                    {saving ? "Uploading…" : "Confirm upload"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Typed academic session ("2025-26"). Wrong formats are rejected with a message. */
function SessionInput({
  name,
  defaultValue,
  required,
  onSave,
  onValueChange,
  className = "",
}: {
  name?: string;
  defaultValue?: string;
  required?: boolean;
  onSave?: (label: string, year: number) => void;
  onValueChange?: (year: number | null) => void;
  className?: string;
}) {
  const [err, setErr] = useState(false);
  const check = (el: HTMLInputElement) => {
    const v = el.value.trim();
    const bad = !!v && !parseSession(v);
    el.setCustomValidity(bad ? SESSION_HINT : "");
    setErr(bad);
    return !bad;
  };
  return (
    <div className={className}>
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        placeholder="Session, e.g. 2025-26"
        type="text"
        inputMode="text"
        maxLength={9}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Session"
        aria-invalid={err}
        title={SESSION_HINT}
        onInput={(e) => {
          const value = e.currentTarget.value;
          onValueChange?.(parseSession(value));
          check(e.currentTarget);
        }}
        onBlur={(e) => {
          const el = e.currentTarget;
          if (!check(el)) return;
          const y = parseSession(el.value);
          if (y) {
            const label = sessionLabel(y);
            el.value = label;
            onValueChange?.(y);
            if (onSave && label !== defaultValue) onSave(label, y);
          }
        }}
        className={`${input} ${err ? "!border-red-400 focus:!border-red-400" : ""}`}
      />
      {err && <p className="mt-1 text-[.7rem] text-red-400">Format: 2025-26</p>}
    </div>
  );
}

/* ============================ Broadcast composer ============================ */
type Rcpt = {
  key: string;
  name: string;
  email: string | null;
  photo: string | null;
  kind: "member" | "application" | "committee" | "advisor" | "honor";
  tag: string;
  dept: string | null;
  sessions: string[];
  program: string | null;
  comSession?: number;
};

/**
 * Write one message and send it to many people at once.
 * Every member, applicant, committee entry and advisor is its own row; committee/advisor rows borrow
 * the email of the member record with the same name. Sending opens the admin's Gmail / email app (BCC).
 */
function Broadcast({
  members,
  committee,
  advisors,
  notify,
}: {
  members: Member[];
  committee: Person[];
  advisors: Person[];
  notify: (kind: "ok" | "err", text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [fKind, setFKind] = useState("all");
  const [fDept, setFDept] = useState("");
  const [fSession, setFSession] = useState("");
  const [fProgram, setFProgram] = useState("");

  const people: Rcpt[] = useMemo(() => {
    const key = (n: string) => n.trim().toLowerCase();
    const live = members.filter(
      (m) => m.status === "approved" || m.status === "pending",
    );
    const byName = new Map<string, Member>();
    live.forEach((m) => {
      if (m.email && !byName.has(key(m.full_name)))
        byName.set(key(m.full_name), m);
    });
    const latest = sessionsIn(committee)[0] ?? sessionYears()[1];
    const out: Rcpt[] = live.map((m) => ({
      key: `m${m.id}`,
      name: m.full_name,
      email: m.email || null,
      photo: m.photo_url,
      kind:
        m.status === "pending"
          ? "application"
          : HONOR_ROLES.includes(m.role || "")
            ? "honor"
            : "member",
      tag: m.status === "pending" ? "Application" : m.role || "Member",
      dept: m.department,
      sessions: m.session ? [m.session.trim()] : [],
      program: programOf(m) || null,
    }));
    committee.forEach((p) => {
      const y = rowSession(p, latest);
      const mm = byName.get(key(p.name));
      out.push({
        key: `c${p.id}`,
        name: p.name,
        email: mm?.email || null,
        photo: p.photo_url,
        kind: "committee",
        tag: `${p.role} · ${sessionLabel(y)}`,
        dept: mm?.department || null,
        sessions: [sessionLabel(y)],
        program: mm ? programOf(mm) || null : null,
        comSession: y,
      });
    });
    advisors.forEach((p) => {
      const mm = byName.get(key(p.name));
      out.push({
        key: `a${p.id}`,
        name: p.name,
        email: mm?.email || null,
        photo: p.photo_url,
        kind: HONOR_ROLES.includes(p.role) ? "honor" : "advisor",
        tag: p.role,
        dept: p.dept || mm?.department || null,
        sessions: mm?.session ? [mm.session.trim()] : [],
        program: mm ? programOf(mm) || null : null,
      });
    });
    return out;
  }, [members, committee, advisors]);

  const groups = useMemo(() => {
    const keys = (f: (r: Rcpt) => boolean) =>
      people.filter(f).map((r) => r.key);
    const out: { id: string; label: string; keys: string[] }[] = [
      {
        id: "member",
        label: "All members",
        keys: keys((r) => r.kind === "member"),
      },
      {
        id: "application",
        label: "New applications",
        keys: keys((r) => r.kind === "application"),
      },
      {
        id: "advisor",
        label: "Advisors",
        keys: keys((r) => r.kind === "advisor"),
      },
      {
        id: "honor",
        label: "Honorable & alumni",
        keys: keys((r) => r.kind === "honor"),
      },
    ];
    sessionsIn(committee).forEach((y) =>
      out.push({
        id: `com${y}`,
        label: `Committee ${sessionLabel(y)}`,
        keys: keys((r) => r.kind === "committee" && r.comSession === y),
      }),
    );
    return out;
  }, [people, committee]);

  const deptOpts = useMemo(
    () =>
      Array.from(
        new Set([
          ...DEPARTMENTS,
          ...(people.map((r) => r.dept).filter(Boolean) as string[]),
        ]),
      ),
    [people],
  );
  const sessionOpts = useMemo(
    () =>
      Array.from(new Set(people.flatMap((r) => r.sessions))).sort((x, y) =>
        y.localeCompare(x),
      ),
    [people],
  );
  const countBy = (f: (r: Rcpt) => boolean) => people.filter(f).length;

  const allIn = (keys: string[]) =>
    keys.length > 0 && keys.every((k) => sel.has(k));
  const toggle = (keys: string[]) =>
    setSel((prev) => {
      const next = new Set(prev);
      const on = keys.length > 0 && keys.every((k) => prev.has(k));
      if (on) keys.forEach((k) => next.delete(k));
      else keys.forEach((k) => next.add(k));
      return next;
    });

  const query = q.trim().toLowerCase();
  const shown = people.filter(
    (r) =>
      (fKind === "all" || r.kind === fKind) &&
      (!fDept || r.dept === fDept) &&
      (!fSession || r.sessions.includes(fSession)) &&
      (!fProgram || r.program === fProgram) &&
      (!query ||
        [r.name, r.email, r.tag, r.dept].some((v) =>
          (v || "").toLowerCase().includes(query),
        )),
  );
  const filtered =
    fKind !== "all" || !!fDept || !!fSession || !!fProgram || !!query;

  const chosen = people.filter((r) => sel.has(r.key));
  const emails = Array.from(
    new Set(
      chosen.map((r) => (r.email || "").trim().toLowerCase()).filter(Boolean),
    ),
  );
  const noEmail = Array.from(
    new Set(chosen.filter((r) => !r.email).map((r) => r.name)),
  );
  const BATCH = 40;
  const batches = Array.from(
    { length: Math.ceil(emails.length / BATCH) },
    (_, i) => emails.slice(i * BATCH, i * BATCH + BATCH),
  );
  const gmail = (list: string[]) =>
    `https://mail.google.com/mail/?view=cm&fs=1&bcc=${encodeURIComponent(list.join(","))}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const mailto = (list: string[]) =>
    `mailto:?bcc=${encodeURIComponent(list.join(","))}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const ready = emails.length > 0 && body.trim().length > 0;

  const chip = (active: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
      active
        ? "border-accent bg-accent text-onaccent"
        : "border-line text-muted hover:border-accent/60 hover:text-ink"
    }`;
  const KIND_LABEL: Record<string, string> = {
    all: "Everyone",
    member: "Members",
    application: "Applications",
    committee: "Committee",
    advisor: "Advisors",
    honor: "Honorable & alumni",
  };

  return (
    <Panel
      title="Message everyone"
      hint="Write one message and send it to members, new applicants, a committee session, or hand-picked people. It opens in your Gmail (or email app) with everyone in BCC, so recipients don't see each other's addresses."
      action={
        <button
          onClick={() => setOpen((v) => !v)}
          className={open ? btnGhost : btnPrimary}
        >
          <Icon name={open ? "x" : "mail"} /> {open ? "Close" : "New message"}
        </button>
      }
    >
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              {/* message */}
              <div className="space-y-3">
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject, e.g. Photowalk this Friday"
                  className={input}
                  aria-label="Subject"
                />
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={10}
                  placeholder={"Write your message…\n\n— JUSTPS"}
                  className={`${input} resize-y leading-relaxed`}
                  aria-label="Message"
                />
                <div className="rounded-xl border border-line bg-bg/50 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink">
                      <b>{chosen.length}</b> selected · <b>{emails.length}</b>{" "}
                      email{emails.length === 1 ? "" : "s"}
                    </span>
                    {sel.size > 0 && (
                      <button
                        onClick={() => setSel(new Set())}
                        className="text-xs text-muted underline-offset-2 hover:text-ink hover:underline"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                  {noEmail.length > 0 && (
                    <p className="mt-1.5 text-xs text-amber-500">
                      No email on file for {noEmail.length}:{" "}
                      {noEmail.slice(0, 6).join(", ")}
                      {noEmail.length > 6 ? "…" : ""} — add them under Members
                      with the same name to include them.
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(batches.length ? batches : [[] as string[]]).map(
                      (b, i) => (
                        <a
                          key={i}
                          href={ready ? gmail(b) : undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-disabled={!ready}
                          className={`${btnPrimary} ${ready ? "" : "pointer-events-none opacity-50"}`}
                        >
                          <Icon name="mail" />{" "}
                          {batches.length > 1
                            ? `Gmail batch ${i + 1} (${b.length})`
                            : "Send with Gmail"}
                        </a>
                      ),
                    )}
                    <a
                      href={
                        ready && batches.length <= 1
                          ? mailto(emails)
                          : undefined
                      }
                      className={`${btnGhost} ${ready && batches.length <= 1 ? "" : "pointer-events-none opacity-50"}`}
                    >
                      Email app
                    </a>
                    <button
                      disabled={!emails.length}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            emails.join(", "),
                          );
                          notify(
                            "ok",
                            `${emails.length} email addresses copied`,
                          );
                        } catch {
                          notify(
                            "err",
                            "Couldn't copy — select and copy manually",
                          );
                        }
                      }}
                      className={`${btnGhost} disabled:opacity-50`}
                    >
                      Copy emails
                    </button>
                  </div>
                  {!body.trim() && emails.length > 0 && (
                    <p className="mt-2 text-xs text-dim">
                      Write a message to enable sending.
                    </p>
                  )}
                  {batches.length > 1 && (
                    <p className="mt-2 text-xs text-dim">
                      Large lists are split into batches of {BATCH} so Gmail
                      accepts them — send each batch.
                    </p>
                  )}
                </div>
              </div>

              {/* recipients */}
              <div className="space-y-4">
                <div>
                  <div className="mb-2 font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
                    Quick groups — click to add or remove
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {groups.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => toggle(g.keys)}
                        disabled={!g.keys.length}
                        className={`${chip(allIn(g.keys))} disabled:opacity-40`}
                      >
                        {allIn(g.keys) ? "✓ " : ""}
                        {g.label} ({g.keys.length})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-line">
                  <div className="space-y-2 border-b border-line bg-bg/50 p-2">
                    <div className="px-1 font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
                      Filter the list
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        value={fKind}
                        onChange={(e) => setFKind(e.target.value)}
                        className={input}
                        aria-label="Group"
                      >
                        {Object.entries(KIND_LABEL).map(([k, l]) => (
                          <option key={k} value={k}>
                            {l} (
                            {k === "all"
                              ? people.length
                              : countBy((r) => r.kind === k)}
                            )
                          </option>
                        ))}
                      </select>
                      <select
                        value={fDept}
                        onChange={(e) => setFDept(e.target.value)}
                        className={input}
                        aria-label="Department"
                      >
                        <option value="">All departments</option>
                        {deptOpts.map((d) => (
                          <option key={d} value={d}>
                            {d} ({countBy((r) => r.dept === d)})
                          </option>
                        ))}
                      </select>
                      <select
                        value={fSession}
                        onChange={(e) => setFSession(e.target.value)}
                        className={input}
                        aria-label="Session"
                      >
                        <option value="">All sessions</option>
                        {sessionOpts.map((y) => (
                          <option key={y} value={y}>
                            Session {y} (
                            {countBy((r) => r.sessions.includes(y))})
                          </option>
                        ))}
                      </select>
                      <select
                        value={fProgram}
                        onChange={(e) => setFProgram(e.target.value)}
                        className={input}
                        aria-label="Degree level"
                      >
                        <option value="">All degree levels</option>
                        {["Honours", "Masters", "PhD"].map((d) => (
                          <option key={d} value={d}>
                            {d} ({countBy((r) => r.program === d)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search name, email, role…"
                        className={`${input} min-w-0 flex-1`}
                        aria-label="Search people"
                      />
                      <button
                        onClick={() => toggle(shown.map((r) => r.key))}
                        disabled={!shown.length}
                        className={`${btnGhost} whitespace-nowrap !px-3 !py-1.5 !text-xs disabled:opacity-50`}
                      >
                        {allIn(shown.map((r) => r.key))
                          ? `Unselect these ${shown.length}`
                          : `Select these ${shown.length}`}
                      </button>
                      {filtered && (
                        <button
                          onClick={() => {
                            setFKind("all");
                            setFDept("");
                            setFSession("");
                            setFProgram("");
                            setQ("");
                          }}
                          className="text-xs text-muted underline-offset-2 hover:text-ink hover:underline"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="max-h-80 divide-y divide-line overflow-y-auto">
                    {shown.length === 0 && (
                      <p className="p-4 text-sm text-muted">
                        No one matches these filters.
                      </p>
                    )}
                    {shown.map((r) => (
                      <label
                        key={r.key}
                        className="flex cursor-pointer items-center gap-3 px-3 py-2 transition-colors hover:bg-surface"
                      >
                        <input
                          type="checkbox"
                          checked={sel.has(r.key)}
                          onChange={() => toggle([r.key])}
                          className="h-4 w-4 accent-[rgb(var(--c-accent))]"
                        />
                        <Avatar
                          src={r.photo}
                          name={r.name}
                          className="h-8 w-8"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-ink">
                            {r.name}
                          </span>
                          <span
                            className={`block truncate text-xs ${r.email ? "text-muted" : "text-amber-500"}`}
                          >
                            {r.email || "No email on file"}
                          </span>
                        </span>
                        <span
                          className={`max-w-[45%] truncate whitespace-nowrap rounded-full px-2 py-0.5 text-[.62rem] ${
                            r.kind === "application"
                              ? "bg-amber-500/15 text-amber-500"
                              : "bg-accent/10 text-accent"
                          }`}
                        >
                          {r.tag}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  );
}

/* ========================== drag-to-reorder ========================== */
type DragHandle = {
  attributes: Record<string, unknown>;
  listeners: Record<string, unknown> | undefined;
  dragging: boolean;
};

function SortableItem({
  id,
  children,
}: {
  id: string;
  children: (h: DragHandle) => ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 30 : undefined,
        position: "relative",
      }}
      className={
        isDragging ? "scale-[1.02] opacity-90 shadow-2xl shadow-black/40" : ""
      }
    >
      {children({
        attributes: attributes as unknown as Record<string, unknown>,
        listeners,
        dragging: isDragging,
      })}
    </div>
  );
}

/** Drag items (mouse, touch or keyboard) to reorder; onReorder gets the new order. */
function Sortable<T>({
  items,
  getId,
  onReorder,
  grid,
  className,
  children,
}: {
  items: T[];
  getId: (item: T) => string;
  onReorder: (next: T[]) => void;
  grid?: boolean;
  className?: string;
  children: (item: T, index: number, handle: DragHandle) => ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const ids = items.map(getId);
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = ids.indexOf(String(e.active.id));
    const to = ids.indexOf(String(e.over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(items, from, to));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext
        items={ids}
        strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}
      >
        <div className={className}>
          {items.map((item, i) => (
            <SortableItem key={ids[i]} id={ids[i]}>
              {(h) => children(item, i, h)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function Avatar({
  src,
  name,
  className = "h-10 w-10",
}: {
  src: string | null | undefined;
  name: string;
  className?: string;
}) {
  return (
    <span
      className={`grid flex-none place-items-center overflow-hidden rounded-full bg-bg font-serif text-xs text-muted ${className}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumb(src)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}

function Empty({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-accent/10 text-accent">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <div className="mt-4 font-serif text-lg">{title}</div>
      {text && <p className="mt-1 max-w-[42ch] text-sm text-muted">{text}</p>}
    </div>
  );
}

function Toggle({
  on,
  onClick,
  onLabel,
  offLabel,
  icon,
}: {
  on: boolean;
  onClick: () => void;
  onLabel: string;
  offLabel: string;
  icon?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[.66rem] font-medium uppercase tracking-wider transition-colors ${
        on
          ? "border-accent/50 bg-accent/15 text-accent"
          : "border-line text-dim hover:text-muted"
      }`}
    >
      {icon && <Icon name={icon} className="h-3.5 w-3.5" />}
      {on ? onLabel : offLabel}
    </button>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  if (children === null || children === undefined || children === "")
    return null;
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

/* ================================ page ================================ */
export default function AdminPage() {
  const [sb] = useState(() => (configured ? createClient() : null));
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [authErr, setAuthErr] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const [section, setSection] = useState<Section>("overview");
  const [drawer, setDrawer] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);

  const [members, setMembers] = useState<Member[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [eventPhotos, setEventPhotos] = useState<Record<string, EvPhoto[]>>({});
  const [committee, setCommittee] = useState<Person[]>([]);
  const [advisors, setAdvisors] = useState<Person[]>([]);
  const [gallery, setGallery] = useState<Gal[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  // UI state
  const [appTab, setAppTab] = useState<"pending" | "rejected">("pending");
  const [memberQ, setMemberQ] = useState("");
  const [memberDept, setMemberDept] = useState("All");
  const [memberYear, setMemberYear] = useState("All");
  const [memberGroup, setMemberGroup] = useState<
    "all" | "advisors" | "honorable" | "committee" | "members"
  >("all");
  const [memberSession, setMemberSession] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [addMember, setAddMember] = useState(false);
  const [openMsg, setOpenMsg] = useState<string | null>(null);
  const [openEvent, setOpenEvent] = useState<string | null>(null);
  const [comSession, setComSession] = useState<number | null>(null);
  const [newCommitteeSession, setNewCommitteeSession] = useState<number | null>(null);
  const [galFilter, setGalFilter] = useState<
    "all" | "sphere" | "grid" | "events" | "hidden"
  >("all");

  /* ---------------- toasts & data ---------------- */
  const toast = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);

  const load = useCallback(async () => {
    if (!sb) return;
    const [m, e, ep, c, a, g, s, msg, ach] = await Promise.all([
      sb.from("members").select("*").order("created_at", { ascending: false }),
      sb.from("events").select("*").order("sort_order"),
      sb.from("event_photos").select("*").order("sort_order"),
      sb.from("committee").select("*").order("sort_order"),
      sb.from("advisors").select("*").order("sort_order"),
      sb.from("gallery").select("*").order("sort_order"),
      sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      sb
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false }),
      sb
        .from("achievements")
        .select("*")
        .order("sort_order")
        .order("year", { ascending: false }),
    ]);
    setMembers((m.data as Member[]) || []);
    setEvents((e.data as Ev[]) || []);
    const grouped: Record<string, EvPhoto[]> = {};
    ((ep.data as EvPhoto[]) || []).forEach((p) => {
      (grouped[p.event_id] ||= []).push(p);
    });
    setEventPhotos(grouped);
    setCommittee((c.data as Person[]) || []);
    setAdvisors(
      ((a.data as (Person & { dept?: string | null })[]) || []).map((x) => ({
        ...x,
      })),
    );
    const galRows = (g.data as Gal[]) || [];
    setGallery(galRows);
    // repair sphere copies of event photos saved as hidden (visitors can't read hidden rows,
    // so those photos never reached the public sphere)
    const evUrlSet = new Set(
      ((ep.data as EvPhoto[]) || []).map((p) => p.image_url),
    );
    const hiddenCopies = galRows
      .filter((x) => x.in_sphere && !x.visible && evUrlSet.has(x.image_url))
      .map((x) => x.id);
    if (hiddenCopies.length) {
      sb.from("gallery")
        .update({ visible: true })
        .in("id", hiddenCopies)
        .then(({ error }) => {
          if (!error) {
            setGallery((prev) =>
              prev.map((x) =>
                hiddenCopies.includes(x.id) ? { ...x, visible: true } : x,
              ),
            );
            refreshSite();
          }
        });
    }
    setMessages((msg.data as Message[]) || []);
    setAchievements((ach.data as Achievement[]) || []);
    const raw = s.data as Partial<Settings> | null;
    const st: Settings = {
      id: 1,
      hero_images: raw?.hero_images || [],
      about_text: raw?.about_text ?? "",
      theme: raw?.theme || {},
      contact: raw?.contact || {},
      stats: raw?.stats || {},
    };
    setSettings(st);
    setNeedsUpgrade(
      !!msg.error ||
        !!ach.error ||
        !raw ||
        !("contact" in raw) ||
        !("stats" in raw),
    );
  }, [sb]);

  // the public pages are cached for speed — refresh them whenever the admin changes something
  const refreshSite = useCallback(async () => {
    if (!sb) return;
    const { data } = await sb.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    try {
      const res = await fetch("/api/revalidate", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      // Vercel hands the first visitor after a purge the old copy while it rebuilds,
      // so load the public pages here to trigger the rebuild — real visitors then get the new version
      const warm = () =>
        Promise.all(
          [
            "/",
            "/gallery",
            "/events",
            "/committee",
            "/advisors",
            "/achievements",
            "/contact",
            "/join",
          ].map((path) => fetch(path, { cache: "no-store" }).catch(() => {})),
        );
      await warm();
      setTimeout(warm, 2000);
    } catch {
      /* the 5-minute cache refresh still catches up */
    }
  }, [sb]);

  const act = useCallback(
    async (fn: () => PromiseLike<unknown>, ok = "Saved") => {
      try {
        const res = (await fn()) as Result;
        if (res && res.error) toast("err", res.error.message);
        else {
          toast("ok", ok);
          refreshSite();
        }
      } catch (e) {
        toast("err", (e as Error)?.message || "Something went wrong");
      }
      await load();
    },
    [toast, load, refreshSite],
  );

  const upload = useCallback(
    async (file: File, folder: string, maxDim = 1920) => {
      if (!sb) return null;
      try {
        return await uploadImage(sb, file, folder, maxDim);
      } catch (e) {
        toast("err", (e as Error)?.message || "Upload failed");
        return null;
      }
    },
    [sb, toast],
  );

  const uploadMany = async (
    files: File[],
    folder: string,
    onEach: (url: string, i: number) => PromiseLike<unknown>,
    maxDim = 1920,
  ) => {
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      setBusy(`Optimising & uploading ${i + 1} of ${files.length}…`);
      const u = await upload(files[i], folder, maxDim);
      if (u) {
        const r = (await onEach(u, i)) as Result;
        if (r && r.error) toast("err", r.error.message);
        else ok++;
      }
    }
    setBusy(null);
    if (ok) {
      toast("ok", `${ok} photo${ok > 1 ? "s" : ""} uploaded`);
      refreshSite();
    }
    await load();
  };

  /* ---------------- auth ---------------- */
  useEffect(() => {
    if (!sb) {
      setChecking(false);
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [sb]);

  useEffect(() => {
    if (!sb || !session) {
      setIsAdmin(null);
      return;
    }
    sb.rpc("is_admin").then(({ data }) => {
      setIsAdmin(!!data);
      if (data) load();
    });
  }, [sb, session, load]);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    if (!sb) return;
    setAuthErr("");
    setSigningIn(true);
    const { error } = await sb.auth.signInWithPassword({
      email,
      password: pass,
    });
    setSigningIn(false);
    if (error) setAuthErr(error.message);
  }

  const go = (s: Section) => {
    setSection(s);
    setDrawer(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ---------------- derived ---------------- */
  const today = new Date().toISOString().slice(0, 10);
  const pending = members.filter((m) => m.status === "pending");
  const approved = members.filter((m) => m.status === "approved");
  const rejected = members.filter((m) => m.status === "rejected");
  const unread = messages.filter((m) => !m.is_read).length;
  const upcomingCount = events.filter(
    (e) => e.event_date && e.event_date > today,
  ).length;
  const sphereCount = gallery.filter((g) => g.in_sphere).length;
  const yearOfIso = (iso?: string | null) =>
    iso ? String(new Date(iso).getFullYear()) : "";
  const joinedYear = (m: Member) => yearOfIso(m.approved_at || m.created_at);
  // filter choices come from everyone shown on the Members page, not just general members
  const depts = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(
          [
            ...approved.map((m) => m.department),
            ...advisors.map((p) => p.dept),
          ].filter(Boolean) as string[],
        ),
      ).sort(),
    ],
    [approved, advisors],
  );
  const memberYears = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...approved.map(joinedYear),
            ...advisors.map((p) => yearOfIso(p.created_at)),
            ...committee.map((p) => yearOfIso(p.created_at)),
          ].filter(Boolean),
        ),
      ).sort((a, b) => b.localeCompare(a)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [approved, advisors, committee],
  );
  const memberSessions = useMemo(() => {
    const latest = sessionsIn(committee)[0] ?? sessionYears()[1];
    return Array.from(
      new Set(
        [
          ...approved.map((m) => (m.session || "").trim()),
          ...committee.map((p) => sessionLabel(rowSession(p, latest))),
        ].filter(Boolean),
      ),
    ).sort((a, b) => b.localeCompare(a));
  }, [approved, committee]);
  const shownMembers = useMemo(() => {
    const n = memberQ.trim().toLowerCase();
    return approved.filter(
      (m) =>
        (memberDept === "All" || m.department === memberDept) &&
        (memberYear === "All" || joinedYear(m) === memberYear) &&
        (memberSession === "All" ||
          (m.session || "").trim() === memberSession) &&
        (!n ||
          [m.full_name, m.email, m.student_id, m.phone, m.department].some(
            (v) => (v || "").toLowerCase().includes(n),
          )),
    );
  }, [approved, memberQ, memberDept, memberYear, memberSession]);
  const selMember = members.find((m) => m.id === selected) || null;

  /* ---------------- actions ---------------- */
  /* ---------------- drag-to-reorder saves ---------------- */
  const reorderEvents = async (next: Ev[]) => {
    const changed = next
      .map((e, i) => ({ e, i }))
      .filter(({ e, i }) => e.sort_order !== i);
    setEvents(next.map((e, i) => ({ ...e, sort_order: i })));
    if (!changed.length) return;
    await act(async () => {
      const res = await Promise.all(
        changed.map(({ e, i }) =>
          sb!.from("events").update({ sort_order: i }).eq("id", e.id),
        ),
      );
      return res.find((r) => r.error) || { error: null };
    }, "Event order saved");
  };
  const reorderSlides = async (next: string[]) => {
    setSettings((st) => (st ? { ...st, hero_images: next } : st));
    await act(
      () => sb!.from("site_settings").update({ hero_images: next }).eq("id", 1),
      "Slide order saved",
    );
  };

  const exportCsv = () => {
    const cols: (keyof Member)[] = [
      "full_name",
      "student_id",
      "department",
      "session",
      "experience",
      "blood_group",
      "email",
      "phone",
      "facebook",
      "role",
      "payment_method",
      "payment_ref",
      "approved_at",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      cols.join(","),
      ...approved.map((m) => cols.map((c) => esc(m[c])).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `justps-members-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const createEvent = async (f: FormData, form: HTMLFormElement) => {
    const title = String(f.get("title") || "").trim();
    if (!title) return;
    const slug = title
      .toLowerCase()
      .replace(/[^\w]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const file = f.get("cover") as File | null;
    setBusy("Creating event…");
    const cover_url =
      file && file.size ? await upload(file, `events/${slug}`) : null;
    await act(
      () =>
        sb!.from("events").insert({
          title,
          slug,
          summary: String(f.get("summary") || "") || null,
          event_date: String(f.get("date") || "") || null,
          cover_url,
          is_flagship: true,
          sort_order: events.length,
        }),
      "Event created",
    );
    setBusy(null);
    form.reset();
  };

  const addPerson = async (
    kind: "committee" | "advisors",
    f: FormData,
    form: HTMLFormElement,
  ) => {
    const file = f.get("photo") as File | null;
    setBusy("Saving…");
    const photo_url = file && file.size ? await upload(file, kind, 1000) : null;
    const row: Record<string, unknown> = {
      name: String(f.get("name") || "").trim(),
      role: String(f.get("role") || "").trim(),
      photo_url,
      sort_order: (kind === "committee" ? committee : advisors).length,
    };
    if (kind === "advisors")
      row.dept = String(f.get("dept") || "").trim() || null;
    if (kind === "committee") {
      const y = parseSession(String(f.get("year") || ""));
      if (
        y &&
        y > 2026 &&
        HISTORICAL_COMMITTEE_ROLES.includes(String(row.role))
      ) {
        setBusy(null);
        toast(
          "err",
          "These historical roles can only be used through the 2025-26 session.",
        );
        return;
      }
      if (y) {
        row.year = y;
        setComSession(y);
      }
    }
    await act(() => sb!.from(kind).insert(row), "Added");
    setBusy(null);
    form.reset();
  };

  const addMemberManually = async (f: FormData, form: HTMLFormElement) => {
    const file = f.get("photo") as File | null;
    setBusy("Saving member…");
    const photo_url =
      file && file.size ? await upload(file, "members", 900) : null;
    await act(
      () =>
        sb!.from("members").insert({
          full_name: String(f.get("name") || "").trim(),
          email: String(f.get("email") || "").trim(),
          student_id: String(f.get("student_id") || "").trim() || null,
          department: String(f.get("dept") || "").trim() || null,
          session: (() => {
            const y = parseSession(String(f.get("session") || ""));
            return y ? sessionLabel(y) : null;
          })(),
          phone: String(f.get("phone") || "").trim() || null,
          role: String(f.get("role") || "").trim() || "Member",
          photo_url,
          status: "approved",
          approved_at: new Date().toISOString(),
        }),
      "Member added",
    );
    setBusy(null);
    form.reset();
    setAddMember(false);
  };

  const saveContact = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const contact: Record<string, string> = { ...(settings?.contact || {}) };
    [
      "email",
      "phone",
      "address",
      "hours",
      "facebook",
      "instagram",
      "youtube",
      "linkedin",
      "fee",
      "bkash",
    ].forEach((k) => {
      contact[k] = String(f.get(k) || "").trim();
    });
    await act(
      () => sb!.from("site_settings").update({ contact }).eq("id", 1),
      "Contact details saved",
    );
  };

  const addAchievement = async (f: FormData, form: HTMLFormElement) => {
    const file = f.get("photo") as File | null;
    const val = (k: string) => String(f.get(k) || "").trim() || null;
    setBusy("Saving achievement…");
    const image_url =
      file && file.size ? await upload(file, "achievements", 1920) : null;
    await act(
      () =>
        sb!.from("achievements").insert({
          title: String(f.get("title") || "").trim(),
          award: val("award"),
          winner: val("winner"),
          organizer: val("organizer"),
          year: val("year"),
          description: val("description"),
          image_url,
          sort_order: achievements.length,
        }),
      "Achievement added",
    );
    setBusy(null);
    form.reset();
  };

  const saveStats = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const stats: Record<string, string> = {};
    ["exhibitions", "workshops", "photowalks"].forEach((k) => {
      stats[k] = String(f.get(k) || "").trim();
    });
    await act(
      () => sb!.from("site_settings").update({ stats }).eq("id", 1),
      "Home page numbers saved",
    );
  };

  /* ================================ screens ================================ */
  if (!configured)
    return (
      <Center>
        <h1 className="font-serif text-3xl">Admin</h1>
        <p className="mt-3 text-sm text-muted">
          Supabase environment variables are missing.
        </p>
      </Center>
    );

  if (checking || (session && isAdmin === null))
    return (
      <Center>
        <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <p className="mt-4 text-sm text-muted">Checking access…</p>
      </Center>
    );

  if (!session)
    return (
      <Center>
        <div className="flex items-center gap-3">
          <Logo className="h-10 text-accent" />
          <div>
            <div className="font-serif text-2xl">JUSTPS Admin</div>
            <div className="text-xs text-muted">Sign in to manage the site</div>
          </div>
        </div>
        <form onSubmit={signIn} className="mt-7 flex flex-col gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@justps.org"
            autoComplete="email"
            className={`${input} py-3`}
          />
          <input
            type="password"
            required
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            className={`${input} py-3`}
          />
          <button disabled={signingIn} className={`${btnPrimary} mt-1 py-3`}>
            {signingIn ? "Signing in…" : "Sign in"}
          </button>
          {authErr && (
            <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {authErr}
            </p>
          )}
        </form>
        <Link
          href="/"
          className="mt-6 block text-center text-xs text-muted hover:text-accent"
        >
          ← Back to the site
        </Link>
      </Center>
    );

  if (isAdmin === false)
    return (
      <Center>
        <h1 className="font-serif text-2xl">Not authorised</h1>
        <p className="mt-3 text-sm text-muted">
          {session.user.email} isn&apos;t on the admin list. Add it to the{" "}
          <code className="text-accent">admins</code> table in Supabase.
        </p>
        <button
          onClick={() => sb!.auth.signOut()}
          className={`${btnGhost} mt-6`}
        >
          Sign out
        </button>
      </Center>
    );

  /* ================================ sections ================================ */
  const renderOverview = () => {
    const stats: {
      label: string;
      value: number | string;
      sub?: string;
      icon: string;
      to: Section;
      alert?: boolean;
    }[] = [
      {
        label: "Pending applications",
        value: pending.length,
        icon: "inbox",
        to: "applications",
        alert: pending.length > 0,
      },
      {
        label: "Members",
        value: approved.length,
        icon: "users",
        to: "members",
      },
      {
        label: "Unread messages",
        value: unread,
        icon: "mail",
        to: "messages",
        alert: unread > 0,
      },
      {
        label: "Events",
        value: events.length,
        sub: `${upcomingCount} upcoming`,
        icon: "calendar",
        to: "events",
      },
      {
        label: "Gallery frames",
        value: gallery.length,
        sub: `${sphereCount} in sphere`,
        icon: "image",
        to: "gallery",
      },
    ];
    return (
      <div className="space-y-6">
        {needsUpgrade && (
          <div className="flex gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-200">
            <Icon name="zap" className="mt-0.5 h-4 w-4 flex-none" />
            <div>
              <b className="font-semibold">One-time database update needed.</b>{" "}
              Run <code>supabase/upgrade_v2.sql</code> in the Supabase SQL
              editor to enable applications, messages, achievements and contact
              settings.
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {stats.map((s, i) => (
            <motion.button
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.35, ease: EASE }}
              onClick={() => go(s.to)}
              className="group rounded-2xl border border-line bg-surface/70 p-4 text-left transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-accent/50 sm:p-5"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent/10 text-accent">
                  <Icon name={s.icon} className="h-[18px] w-[18px]" />
                </span>
                {s.alert && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                )}
              </div>
              <div className="mt-4 font-serif text-3xl">{s.value}</div>
              <div className="mt-1 text-xs text-muted">{s.label}</div>
              {s.sub && (
                <div className="mt-0.5 text-[.68rem] text-dim">{s.sub}</div>
              )}
            </motion.button>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Waiting for review"
            action={
              <button
                onClick={() => go("applications")}
                className="text-xs text-accent hover:underline"
              >
                Review all →
              </button>
            }
          >
            {pending.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">
                No pending applications — all caught up.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {pending.slice(0, 5).map((m) => (
                  <li key={m.id}>
                    <button
                      onClick={() => go("applications")}
                      className="flex w-full items-center gap-3 py-3 text-left"
                    >
                      <Avatar src={m.photo_url} name={m.full_name} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-ink">
                          {m.full_name}
                        </div>
                        <div className="truncate text-xs text-muted">
                          {m.department || "—"}
                        </div>
                      </div>
                      <span className="text-[.68rem] text-dim">
                        {timeAgo(m.created_at)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel
            title="Latest messages"
            action={
              <button
                onClick={() => go("messages")}
                className="text-xs text-accent hover:underline"
              >
                Open inbox →
              </button>
            }
          >
            {messages.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">
                No messages yet.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {messages.slice(0, 5).map((m) => (
                  <li key={m.id}>
                    <button
                      onClick={() => {
                        setOpenMsg(m.id);
                        go("messages");
                      }}
                      className="flex w-full items-center gap-3 py-3 text-left"
                    >
                      <span
                        className={`h-2 w-2 flex-none rounded-full ${m.is_read ? "bg-transparent" : "bg-accent"}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-ink">
                          {m.subject || m.message.slice(0, 60)}
                        </div>
                        <div className="truncate text-xs text-muted">
                          {m.name}
                        </div>
                      </div>
                      <span className="text-[.68rem] text-dim">
                        {timeAgo(m.created_at)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title="Quick actions">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {(
              [
                ["events", "calendar", "Create an event"],
                ["gallery", "upload", "Upload photos"],
                ["site", "home", "Edit home page"],
              ] as [Section, string, string][]
            ).map(([to, icon, label]) => (
              <button
                key={label}
                onClick={() => go(to)}
                className="flex items-center gap-3 rounded-xl border border-line bg-bg/50 p-3 text-left text-sm text-muted transition-colors hover:border-accent/50 hover:text-ink"
              >
                <Icon name={icon} className="h-4 w-4 text-accent" />
                {label}
              </button>
            ))}
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-xl border border-line bg-bg/50 p-3 text-sm text-muted transition-colors hover:border-accent/50 hover:text-ink"
            >
              <Icon name="external" className="h-4 w-4 text-accent" />
              View live site
            </a>
          </div>
        </Panel>
      </div>
    );
  };

  const renderApplications = () => {
    const list = appTab === "pending" ? pending : rejected;
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          {(
            [
              ["pending", `Pending (${pending.length})`],
              ["rejected", `Rejected (${rejected.length})`],
            ] as ["pending" | "rejected", string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setAppTab(id)}
              className={`rounded-full border px-4 py-1.5 text-xs transition-colors ${appTab === id ? "border-accent bg-accent text-onaccent" : "border-line text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {list.length === 0 ? (
          <Empty
            icon="inbox"
            title={
              appTab === "pending"
                ? "No applications waiting"
                : "Nothing rejected"
            }
            text={
              appTab === "pending"
                ? "New applications from the “Become a Member” page will land here."
                : undefined
            }
          />
        ) : (
          <AnimatePresence initial={false}>
            {list.map((m) => (
              <motion.article
                key={m.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="overflow-hidden rounded-2xl border border-line bg-surface/70"
              >
                <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-[150px_1fr]">
                  <a
                    href={m.photo_url || undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="block aspect-square w-28 overflow-hidden rounded-xl bg-bg md:w-full"
                  >
                    {m.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb(m.photo_url)}
                        alt={m.full_name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center font-serif text-3xl text-muted">
                        {initials(m.full_name)}
                      </span>
                    )}
                  </a>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl">{m.full_name}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[.6rem] uppercase tracking-wider ${
                          m.status === "rejected"
                            ? "bg-red-500/15 text-red-300"
                            : "bg-accent/15 text-accent"
                        }`}
                      >
                        {m.status}
                      </span>
                      <span className="text-xs text-dim">
                        applied {timeAgo(m.created_at)}
                      </span>
                    </div>
                    <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                      <Detail label="Student ID">{m.student_id}</Detail>
                      <Detail label="Department">{m.department}</Detail>
                      <Detail label="Experience">
                        {m.experience || (programOf(m) ? null : m.interest)}
                      </Detail>
                      <Detail label="Blood group">{m.blood_group}</Detail>
                      <Detail label="Email">
                        <a
                          href={`mailto:${m.email}`}
                          className="text-accent hover:underline"
                        >
                          {m.email}
                        </a>
                      </Detail>
                      <Detail label="Phone">
                        {m.phone ? (
                          <a
                            href={`tel:${m.phone}`}
                            className="hover:text-accent"
                          >
                            {m.phone}
                          </a>
                        ) : null}
                      </Detail>
                      <Detail label="Facebook">
                        {m.facebook ? (
                          <a
                            href={m.facebook}
                            target="_blank"
                            rel="noreferrer"
                            className="text-accent hover:underline"
                          >
                            Open profile ↗
                          </a>
                        ) : null}
                      </Detail>
                      <Detail label="Payment">{payLabel(m)}</Detail>
                      <Detail label="Session">{m.session}</Detail>
                      <Detail label="Degree level">{programOf(m)}</Detail>
                    </dl>
                    {(m.motivation || m.bio) && (
                      <blockquote className="mt-4 rounded-xl border-l-2 border-accent bg-bg/60 px-4 py-3 text-sm text-muted">
                        “{m.motivation || m.bio}”
                      </blockquote>
                    )}
                    {m.status === "pending" ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const role =
                            String(
                              new FormData(e.currentTarget).get("role") ||
                                "Member",
                            ).trim() || "Member";
                          act(
                            () =>
                              sb!
                                .from("members")
                                .update({
                                  status: "approved",
                                  approved_at: new Date().toISOString(),
                                  role,
                                })
                                .eq("id", m.id),
                            `${m.full_name} approved — added to Members`,
                          );
                        }}
                        className="mt-5 flex flex-wrap items-center gap-2"
                      >
                        <Sel
                          name="role"
                          defaultValue={m.role || "Member"}
                          current={m.role}
                          options={MEMBER_ROLES}
                          className="w-52"
                          aria-label="Role"
                        />
                        <button type="submit" className={btnOk}>
                          <Icon name="check" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            act(
                              () =>
                                sb!
                                  .from("members")
                                  .update({ status: "rejected" })
                                  .eq("id", m.id),
                              "Application rejected",
                            )
                          }
                          className={btnDanger}
                        >
                          <Icon name="x" /> Reject
                        </button>
                      </form>
                    ) : (
                      <div className="mt-5 flex flex-wrap gap-2">
                        <button
                          onClick={() =>
                            act(
                              () =>
                                sb!
                                  .from("members")
                                  .update({ status: "pending" })
                                  .eq("id", m.id),
                              "Moved back to pending",
                            )
                          }
                          className={btnGhost}
                        >
                          Restore to pending
                        </button>
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                `Delete ${m.full_name}'s application permanently?`,
                              )
                            )
                              act(
                                () =>
                                  sb!.from("members").delete().eq("id", m.id),
                                "Application deleted",
                              );
                          }}
                          className={btnDanger}
                        >
                          <Icon name="trash" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        )}
      </div>
    );
  };

  const renderMembers = () => (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/70 p-3 sm:flex-row sm:items-center sm:p-4">
        <div className="relative flex-1">
          <Icon
            name="search"
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim"
          />
          <input
            value={memberQ}
            onChange={(e) => setMemberQ(e.target.value)}
            placeholder="Search name, email, student ID, phone…"
            className={`${input} pl-9`}
          />
        </div>
        <select
          value={memberYear}
          onChange={(e) => setMemberYear(e.target.value)}
          className={`${input} sm:w-36`}
          aria-label="Joined year"
        >
          <option value="All">All years</option>
          {memberYears.map((y) => (
            <option key={y} value={y}>
              Joined {y}
            </option>
          ))}
        </select>
        <select
          value={memberSession}
          onChange={(e) => setMemberSession(e.target.value)}
          className={`${input} sm:w-40`}
          aria-label="Academic session"
        >
          <option value="All">All sessions</option>
          {memberSessions.map((y) => (
            <option key={y} value={y}>
              Session {y}
            </option>
          ))}
        </select>
        {(memberYear !== "All" || memberSession !== "All" || memberQ) && (
          <button
            onClick={() => {
              setMemberYear("All");
              setMemberSession("All");
              setMemberQ("");
            }}
            className={`${btnGhost} whitespace-nowrap`}
          >
            <Icon name="x" /> Clear filters
          </button>
        )}
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            disabled={!approved.length}
            className={btnGhost}
          >
            <Icon name="download" /> CSV
          </button>
          <button
            onClick={() => setAddMember((v) => !v)}
            className={btnPrimary}
          >
            <Icon name="plus" /> Add
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {addMember && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <Panel
              title="Add a member manually"
              hint="For members who joined offline. They're approved immediately."
            >
              <ConfirmForm
                noun="member"
                cta="Add member"
                onConfirm={addMemberManually}
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
              >
                <input
                  name="name"
                  required
                  placeholder="Full name *"
                  className={input}
                />
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="Email *"
                  className={input}
                />
                <input
                  name="student_id"
                  placeholder="Student ID"
                  className={input}
                />
                <Sel
                  name="dept"
                  defaultValue=""
                  options={DEPARTMENTS}
                  placeholder="Department"
                  aria-label="Department"
                />
                <SessionInput name="session" />
                <input name="phone" placeholder="Phone" className={input} />
                <Sel
                  name="role"
                  defaultValue="Member"
                  options={MEMBER_ROLES}
                  aria-label="Role"
                />
                <label className="flex items-center gap-2 text-xs text-muted sm:col-span-2 lg:col-span-3">
                  Photo{" "}
                  <input
                    name="photo"
                    type="file"
                    accept="image/*"
                    aria-label="Photo"
                    className="text-xs"
                  />
                </label>
              </ConfirmForm>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      {(() => {
        const q = memberQ.trim().toLowerCase();
        const match = (...v: (string | null | undefined)[]) =>
          !q || v.some((x) => (x || "").toLowerCase().includes(q));
        const isHonor = (r?: string | null) => HONOR_ROLES.includes(r || "");
        const isCom = (r?: string | null) => COMMITTEE_ROLES.includes(r || "");
        const key = (n: string) => n.trim().toLowerCase();
        // the department / joined-year / session filters apply to every box
        const memberByName = new Map(
          approved.map((m) => [key(m.full_name), m]),
        );
        const pass = (o: {
          dept?: string | null;
          created?: string | null;
          session?: string | null;
        }) =>
          (memberDept === "All" || o.dept === memberDept) &&
          (memberYear === "All" || yearOfIso(o.created) === memberYear) &&
          (memberSession === "All" || o.session === memberSession);
        const latest = sessionsIn(committee)[0] ?? sessionYears()[1];
        // each person appears in one box only: advisors → honorable/alumni → committee → members
        const advRows = sortByRole(
          advisors.filter(
            (p) =>
              !isHonor(p.role) &&
              match(p.name, p.role, p.dept) &&
              pass({ dept: p.dept, created: p.created_at }),
          ),
          ADVISOR_ROLES,
        );
        const advNames = new Set(
          advisors.filter((p) => !isHonor(p.role)).map((p) => key(p.name)),
        );
        const honorRows = advisors.filter(
          (p) =>
            isHonor(p.role) &&
            !advNames.has(key(p.name)) &&
            match(p.name, p.role, p.dept) &&
            pass({ dept: p.dept, created: p.created_at }),
        );
        const honorMembers = shownMembers.filter(
          (m) =>
            isHonor(m.role) &&
            !advNames.has(key(m.full_name)) &&
            !honorRows.some((p) => key(p.name) === key(m.full_name)),
        );
        const seniorNames = new Set([
          ...advNames,
          ...advisors.filter((p) => isHonor(p.role)).map((p) => key(p.name)),
          ...shownMembers
            .filter((m) => isHonor(m.role))
            .map((m) => key(m.full_name)),
        ]);
        // when someone is moved to Honorable/Alumni, the committee rows they had at that moment move with them;
        // committee rows added afterwards (e.g. an older session typed in later) still show here
        const honorSince = new Map<string, string>();
        advisors
          .filter((p) => isHonor(p.role))
          .forEach((p) => honorSince.set(key(p.name), p.created_at || ""));
        const comRows = committee.filter((p) => {
          if (advNames.has(key(p.name))) return false;
          const since = honorSince.get(key(p.name));
          if (since !== undefined && (p.created_at || "") <= since)
            return false;
          return (
            match(p.name, p.role) &&
            pass({
              dept: memberByName.get(key(p.name))?.department ?? null,
              created: p.created_at,
              session: sessionLabel(rowSession(p, latest)),
            })
          );
        });
        const comSessions = Array.from(
          new Set(comRows.map((p) => rowSession(p, latest))),
        ).sort((x, y) => y - x);
        const comNames = new Set(committee.map((p) => key(p.name)));
        const comMembers = shownMembers.filter(
          (m) =>
            isCom(m.role) &&
            !comNames.has(key(m.full_name)) &&
            !seniorNames.has(key(m.full_name)),
        );
        // every registered member with a plain "Member" role is listed here
        const generalMembers = shownMembers.filter(
          (m) => !isHonor(m.role) && !isCom(m.role),
        );
        const honorCount = honorRows.length + honorMembers.length;
        const comCount = comRows.length + comMembers.length;
        const show = (g: typeof memberGroup) =>
          memberGroup === "all" || memberGroup === g;

        const Box = ({
          title,
          count,
          hint,
          children,
        }: {
          title: string;
          count: number;
          hint: string;
          children: ReactNode;
        }) => (
          <section className="overflow-hidden rounded-2xl border border-line bg-surface/50">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line bg-surface/80 px-4 py-3">
              <h3 className="font-serif text-lg">
                {title} <span className="text-sm text-dim">({count})</span>
              </h3>
              <span className="text-xs text-dim">{hint}</span>
            </header>
            {count === 0 ? (
              <p className="px-4 py-5 text-sm text-muted">Nobody here yet.</p>
            ) : (
              <div className="divide-y divide-line">{children}</div>
            )}
          </section>
        );
        const Row = ({
          photo,
          name,
          sub,
          children,
          onOpen,
        }: {
          photo: string | null;
          name: string;
          sub?: string | null;
          children: ReactNode;
          onOpen?: () => void;
        }) => (
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
            <button
              type="button"
              onClick={onOpen}
              disabled={!onOpen}
              className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default"
            >
              <Avatar src={photo} name={name} className="h-10 w-10" />
              <span className="min-w-0">
                <span className="block truncate text-ink">{name}</span>
                {sub && (
                  <span className="block truncate text-xs text-muted">
                    {sub}
                  </span>
                )}
              </span>
            </button>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
              {children}
            </div>
          </div>
        );
        const memberRole = (m: Member) => (
          <Sel
            key={`mr${m.id}${m.role}`}
            defaultValue={m.role || "Member"}
            current={m.role}
            options={MEMBER_ROLES}
            onChange={(e) =>
              act(
                () =>
                  sb!
                    .from("members")
                    .update({ role: e.target.value })
                    .eq("id", m.id),
                "Role updated",
              )
            }
            className="sm:w-56"
            aria-label="Role"
          />
        );

        return (
          <>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "Everyone"],
                  ["advisors", `Advisors (${advRows.length})`],
                  ["honorable", `Honorable & alumni (${honorCount})`],
                  ["committee", `Committee (${comCount})`],
                  ["members", `Members (${generalMembers.length})`],
                ] as [typeof memberGroup, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setMemberGroup(id)}
                  className={`rounded-full border px-4 py-1.5 text-xs transition-colors ${memberGroup === id ? "border-accent bg-accent text-onaccent" : "border-line text-muted hover:text-ink"}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {show("advisors") && (
              <Box
                title="Advisors"
                count={advRows.length}
                hint="Chief Patron · Patron · Advisor"
              >
                {advRows.map((p) => (
                  <Row
                    key={`a${p.id}`}
                    photo={p.photo_url}
                    name={p.name}
                    sub={p.dept}
                  >
                    <Sel
                      key={`ar${p.id}${p.role}`}
                      defaultValue={p.role}
                      current={p.role}
                      options={ADVISOR_ROLES}
                      onChange={(e) =>
                        act(
                          () =>
                            sb!
                              .from("advisors")
                              .update({ role: e.target.value })
                              .eq("id", p.id),
                          "Role updated",
                        )
                      }
                      className="sm:w-56"
                      aria-label="Role"
                    />
                  </Row>
                ))}
              </Box>
            )}

            {show("honorable") && (
              <Box
                title="Honorable members & alumni"
                count={honorCount}
                hint="Past committee members and senior members"
              >
                {honorRows.map((p) => (
                  <Row
                    key={`h${p.id}`}
                    photo={p.photo_url}
                    name={p.name}
                    sub={p.dept}
                  >
                    <Sel
                      key={`hr${p.id}${p.role}`}
                      defaultValue={p.role}
                      current={p.role}
                      options={HONOR_ROLES}
                      onChange={(e) =>
                        act(
                          () =>
                            sb!
                              .from("advisors")
                              .update({ role: e.target.value })
                              .eq("id", p.id),
                          "Role updated",
                        )
                      }
                      className="sm:w-56"
                      aria-label="Role"
                    />
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            `Remove ${p.name} from honorable members & alumni?`,
                          )
                        )
                          act(
                            () => sb!.from("advisors").delete().eq("id", p.id),
                            "Removed",
                          );
                      }}
                      className="grid h-9 w-9 flex-none place-items-center rounded-full border border-line text-muted transition-colors hover:border-red-400/50 hover:text-red-300"
                      aria-label="Remove"
                    >
                      <Icon name="trash" />
                    </button>
                  </Row>
                ))}
                {honorMembers.map((m) => (
                  <Row
                    key={`hm${m.id}`}
                    photo={m.photo_url}
                    name={m.full_name}
                    sub={m.department || m.email}
                    onOpen={() => setSelected(m.id)}
                  >
                    {memberRole(m)}
                  </Row>
                ))}
              </Box>
            )}

            {show("committee") && (
              <Box
                title="Executive committee · all sessions"
                count={comCount}
                hint="When a term ends, move people to Honorable member or Alumni"
              >
                {comSessions.map((y) => (
                  <div key={y}>
                    <div className="flex items-center gap-3 bg-bg/60 px-4 py-2">
                      <span className="text-xs font-bold uppercase tracking-[.14em] text-accent">
                        Session {sessionLabel(y)}
                      </span>
                      {y === latest && (
                        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[.62rem] text-accent">
                          current
                        </span>
                      )}
                    </div>
                    <div className="divide-y divide-line">
                      {sortByRole(
                        comRows.filter((p) => rowSession(p, latest) === y),
                        COMMITTEE_ROLES,
                      ).map((p) => (
                        <Row
                          key={`c${p.id}`}
                          photo={p.photo_url}
                          name={p.name}
                          sub={`Session ${sessionLabel(y)}`}
                        >
                          <Sel
                            key={`cr${p.id}${p.role}`}
                            defaultValue={p.role}
                            current={p.role}
                            options={COMMITTEE_ROLES}
                            disabledOptions={y > 2026 ? HISTORICAL_COMMITTEE_ROLES : []}
                            onChange={(e) =>
                              act(
                                () =>
                                  sb!
                                    .from("committee")
                                    .update({ role: e.target.value })
                                    .eq("id", p.id),
                                "Role updated",
                              )
                            }
                            className="sm:w-52"
                            aria-label="Role"
                          />
                          {HONOR_ROLES.map((r) => (
                            <button
                              key={r}
                              onClick={() => {
                                if (
                                  confirm(
                                    `Move ${p.name} to ${r}? Their ${sessionLabel(y)} committee history is kept.`,
                                  )
                                )
                                  act(
                                    () =>
                                      sb!.from("advisors").insert({
                                        name: p.name,
                                        role: r,
                                        photo_url: p.photo_url,
                                        sort_order: advisors.length,
                                      }),
                                    `Moved to ${r}`,
                                  );
                              }}
                              className={`${btnGhost} whitespace-nowrap !px-3 !py-1.5 !text-xs`}
                            >
                              → {r === "Honorable Member" ? "Honorable" : r}
                            </button>
                          ))}
                        </Row>
                      ))}
                    </div>
                  </div>
                ))}
                {comMembers.length > 0 && (
                  <div>
                    <div className="bg-bg/60 px-4 py-2 text-xs font-bold uppercase tracking-[.14em] text-accent">
                      Members with a committee role
                    </div>
                    <div className="divide-y divide-line">
                      {comMembers.map((m) => (
                        <Row
                          key={`cm${m.id}`}
                          photo={m.photo_url}
                          name={m.full_name}
                          sub={m.department || m.email}
                          onOpen={() => setSelected(m.id)}
                        >
                          {memberRole(m)}
                        </Row>
                      ))}
                    </div>
                  </div>
                )}
              </Box>
            )}

            {show("members") && (
              <Box
                title="General members"
                count={generalMembers.length}
                hint="Click a member for full details"
              >
                {generalMembers.map((m) => (
                  <Row
                    key={`m${m.id}`}
                    photo={m.photo_url}
                    name={m.full_name}
                    sub={[
                      m.department,
                      m.session && `Session ${m.session}`,
                      m.student_id,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    onOpen={() => setSelected(m.id)}
                  >
                    {memberRole(m)}
                    <span className="hidden whitespace-nowrap text-xs text-dim lg:inline">
                      {m.approved_at
                        ? new Date(m.approved_at).toLocaleDateString()
                        : "—"}
                    </span>
                  </Row>
                ))}
              </Box>
            )}
          </>
        );
      })()}

      {/* detail modal */}
      <AnimatePresence>
        {selMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 sm:rounded-3xl sm:p-7"
            >
              <div className="flex items-start gap-4">
                <Avatar
                  src={selMember.photo_url}
                  name={selMember.full_name}
                  className="h-20 w-20 text-xl"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif text-2xl">{selMember.full_name}</h3>
                  <p className="text-sm text-muted">
                    {selMember.department || "—"}
                  </p>
                  <p className="mt-1 text-xs text-dim">
                    Member since{" "}
                    {selMember.approved_at
                      ? new Date(selMember.approved_at).toLocaleDateString()
                      : "—"}
                  </p>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted hover:text-ink"
                  aria-label="Close"
                >
                  <Icon name="x" />
                </button>
              </div>
              <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Detail label="Email">
                  <a
                    href={`mailto:${selMember.email}`}
                    className="text-accent hover:underline"
                  >
                    {selMember.email}
                  </a>
                </Detail>
                <Detail label="Phone">{selMember.phone}</Detail>
                <Detail label="Student ID">{selMember.student_id}</Detail>
                <Detail label="Blood group">{selMember.blood_group}</Detail>
                <Detail label="Experience">
                  {selMember.experience ||
                    (programOf(selMember) ? null : selMember.interest)}
                </Detail>
                <Detail label="Facebook">
                  {selMember.facebook ? (
                    <a
                      href={selMember.facebook}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent hover:underline"
                    >
                      Open profile ↗
                    </a>
                  ) : null}
                </Detail>
                <Detail label="Payment">{payLabel(selMember)}</Detail>
                <Detail label="Session">{selMember.session}</Detail>
                <Detail label="Degree level">{programOf(selMember)}</Detail>
              </dl>
              {(selMember.motivation || selMember.bio) && (
                <blockquote className="mt-5 rounded-xl border-l-2 border-accent bg-bg/60 px-4 py-3 text-sm text-muted">
                  “{selMember.motivation || selMember.bio}”
                </blockquote>
              )}
              <div className="mt-6 border-t border-line pt-5">
                <label className="font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
                  Role
                </label>
                <Sel
                  key={`r${selMember.id}`}
                  defaultValue={selMember.role || "Member"}
                  current={selMember.role}
                  options={MEMBER_ROLES}
                  onChange={(e) =>
                    act(
                      () =>
                        sb!
                          .from("members")
                          .update({ role: e.target.value })
                          .eq("id", selMember.id),
                      "Role updated",
                    )
                  }
                  className="mt-1.5"
                  aria-label="Role"
                />
                <label className="mt-4 block font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
                  Department
                </label>
                <Sel
                  key={`d${selMember.id}`}
                  defaultValue={selMember.department || ""}
                  current={selMember.department}
                  options={DEPARTMENTS}
                  placeholder="—"
                  onChange={(e) =>
                    act(
                      () =>
                        sb!
                          .from("members")
                          .update({ department: e.target.value || null })
                          .eq("id", selMember.id),
                      "Department updated",
                    )
                  }
                  className="mt-1.5"
                  aria-label="Department"
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      act(
                        () =>
                          sb!.from("committee").insert({
                            name: selMember.full_name,
                            role: COMMITTEE_ROLES.includes(selMember.role || "")
                              ? selMember.role
                              : "Executive Member",
                            photo_url: selMember.photo_url,
                            sort_order: committee.length,
                            year: sessionsIn(committee)[0] ?? sessionYears()[1],
                          }),
                        "Added to committee",
                      )
                    }
                    className={btnGhost}
                  >
                    <Icon name="badge" /> Promote to committee
                  </button>
                  <button
                    onClick={() => {
                      if (
                        confirm(`Remove ${selMember.full_name} from members?`)
                      ) {
                        setSelected(null);
                        act(
                          () =>
                            sb!.from("members").delete().eq("id", selMember.id),
                          "Member removed",
                        );
                      }
                    }}
                    className={btnDanger}
                  >
                    <Icon name="trash" /> Remove
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderMessages = () => (
    <div className="space-y-5">
      <Broadcast
        members={members}
        committee={committee}
        advisors={advisors}
        notify={toast}
      />
      <div className="font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
        Inbox · from the Contact page
      </div>
      {renderInbox()}
    </div>
  );

  const renderInbox = () =>
    messages.length === 0 ? (
      <Empty
        icon="mail"
        title="Inbox is empty"
        text="Messages sent from the Contact page will appear here."
      />
    ) : (
      <div className="space-y-2">
        {messages.map((m) => {
          const open = openMsg === m.id;
          return (
            <div
              key={m.id}
              className={`overflow-hidden rounded-2xl border bg-surface/70 transition-colors ${open ? "border-accent/40" : "border-line"}`}
            >
              <button
                onClick={() => {
                  setOpenMsg(open ? null : m.id);
                  if (!open && !m.is_read)
                    act(
                      () =>
                        sb!
                          .from("contact_messages")
                          .update({ is_read: true })
                          .eq("id", m.id),
                      "Marked as read",
                    );
                }}
                className="flex w-full items-center gap-3 p-4 text-left"
              >
                <span
                  className={`h-2 w-2 flex-none rounded-full ${m.is_read ? "bg-line" : "bg-accent"}`}
                />
                <div className="min-w-0 flex-1">
                  <div
                    className={`truncate text-sm ${m.is_read ? "text-muted" : "font-semibold text-ink"}`}
                  >
                    {m.subject || "(no subject)"}
                  </div>
                  <div className="truncate text-xs text-dim">
                    {m.name} · {m.email}
                  </div>
                </div>
                <span className="hidden text-[.68rem] text-dim sm:block">
                  {timeAgo(m.created_at)}
                </span>
                <Icon
                  name="chevron"
                  className={`h-4 w-4 text-dim transition-transform duration-300 ${open ? "rotate-90" : ""}`}
                />
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28 }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-line px-4 pb-4 pt-3 sm:px-6">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                        {m.message}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <a
                          href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "Your message to JUSTPS"}`)}`}
                          className={btnPrimary}
                        >
                          <Icon name="reply" /> Reply
                        </a>
                        <button
                          onClick={() =>
                            act(
                              () =>
                                sb!
                                  .from("contact_messages")
                                  .update({ is_read: false })
                                  .eq("id", m.id),
                              "Marked unread",
                            )
                          }
                          className={btnGhost}
                        >
                          Mark unread
                        </button>
                        <button
                          onClick={() => {
                            if (confirm("Delete this message?"))
                              act(
                                () =>
                                  sb!
                                    .from("contact_messages")
                                    .delete()
                                    .eq("id", m.id),
                                "Message deleted",
                              );
                          }}
                          className={btnDanger}
                        >
                          <Icon name="trash" /> Delete
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    );

  const renderEvents = () => (
    <div className="space-y-5">
      <Panel
        title="Create an event"
        hint="Future dates show as “Upcoming”; once the date passes it becomes a Flagship event automatically. Photos are optimised before upload."
      >
        <ConfirmForm
          noun="event"
          cta="Create event"
          onConfirm={createEvent}
          className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.2fr_1.6fr_auto]"
        >
          <input
            name="title"
            required
            placeholder="Event title *"
            className={input}
          />
          <input
            name="summary"
            placeholder="One-line summary"
            className={input}
          />
          <input name="date" type="date" className={input} aria-label="Date" />
          <label className="flex items-center gap-2 text-xs text-muted md:col-span-2 xl:col-span-3">
            Cover photo{" "}
            <input
              name="cover"
              type="file"
              accept="image/*"
              aria-label="Cover"
              className="text-xs"
            />
          </label>
        </ConfirmForm>
      </Panel>

      {events.length === 0 && (
        <Empty
          icon="calendar"
          title="No events yet"
          text="Create your first event above."
        />
      )}

      {events.length > 1 && (
        <p className="flex items-center gap-1.5 text-xs text-dim">
          <Icon name="grip" className="h-3.5 w-3.5" /> Drag the handle on the
          left of an event to change its position — the same order is used on
          the home page and the Events page.
        </p>
      )}
      <Sortable
        items={events}
        getId={(e) => e.id}
        onReorder={reorderEvents}
        className="space-y-5"
      >
        {(ev, _i, h) => {
          const photos = eventPhotos[ev.id] || [];
          const upcoming = !!ev.event_date && ev.event_date > today;
          const open = openEvent === ev.id;
          return (
            <div
              key={ev.id}
              className={`overflow-hidden rounded-2xl border bg-surface/70 transition-colors ${open ? "border-accent/40" : "border-line"}`}
            >
              <div className="flex items-stretch">
                <button
                  type="button"
                  {...h.attributes}
                  {...h.listeners}
                  className="grid w-9 flex-none cursor-grab touch-none place-items-center border-r border-line text-dim transition-colors hover:bg-bg/50 hover:text-ink active:cursor-grabbing sm:w-11"
                  aria-label={`Drag to move “${ev.title}”`}
                  title="Drag to change the order"
                >
                  <Icon name="grip" className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setOpenEvent(open ? null : ev.id)}
                  className="flex min-w-0 flex-1 items-center gap-4 p-3 text-left sm:p-4"
                >
                  <span className="h-14 w-20 flex-none overflow-hidden rounded-lg bg-bg">
                    {ev.cover_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb(ev.cover_url)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-serif text-lg">
                      {ev.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[.58rem] uppercase tracking-wider ${upcoming ? "bg-accent/15 text-accent" : "bg-emerald-500/15 text-emerald-300"}`}
                      >
                        {upcoming ? "Upcoming" : "Flagship"}
                      </span>
                      {ev.event_date && <span>{ev.event_date}</span>}
                      <span className="text-dim">· {photos.length} photos</span>
                    </div>
                  </div>
                  <Icon
                    name="chevron"
                    className={`h-5 w-5 text-dim transition-transform duration-300 ${open ? "rotate-90" : ""}`}
                  />
                </button>
              </div>

              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-6 border-t border-line p-4 sm:p-6">
                      <div className="grid gap-3 md:grid-cols-[1fr_1.5fr_auto]">
                        <input
                          key={`t${ev.id}`}
                          defaultValue={ev.title}
                          onBlur={(e) =>
                            e.target.value !== ev.title &&
                            act(
                              () =>
                                sb!
                                  .from("events")
                                  .update({ title: e.target.value })
                                  .eq("id", ev.id),
                              "Title saved",
                            )
                          }
                          className={input}
                          aria-label="Title"
                        />
                        <input
                          key={`s${ev.id}`}
                          defaultValue={ev.summary || ""}
                          placeholder="Summary"
                          onBlur={(e) =>
                            e.target.value !== (ev.summary || "") &&
                            act(
                              () =>
                                sb!
                                  .from("events")
                                  .update({ summary: e.target.value || null })
                                  .eq("id", ev.id),
                              "Summary saved",
                            )
                          }
                          className={input}
                          aria-label="Summary"
                        />
                        <input
                          key={`d${ev.id}`}
                          type="date"
                          defaultValue={ev.event_date || ""}
                          onChange={(e) =>
                            act(
                              () =>
                                sb!
                                  .from("events")
                                  .update({
                                    event_date: e.target.value || null,
                                  })
                                  .eq("id", ev.id),
                              "Date saved",
                            )
                          }
                          className={input}
                          aria-label="Date"
                        />
                      </div>

                      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
                        <div>
                          <div className="mb-2 font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
                            Cover
                          </div>
                          <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-xl border border-line bg-bg text-xs text-dim">
                            {ev.cover_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb(ev.cover_url)}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              "No cover yet"
                            )}
                          </div>
                          <div className="mt-2">
                            <Drop
                              compact
                              label={
                                ev.cover_url ? "Change cover" : "Set cover"
                              }
                              onFiles={async (files) => {
                                setBusy("Uploading cover…");
                                const u = await upload(
                                  files[0],
                                  `events/${ev.slug}`,
                                );
                                setBusy(null);
                                if (u)
                                  act(
                                    () =>
                                      sb!
                                        .from("events")
                                        .update({ cover_url: u })
                                        .eq("id", ev.id),
                                    "Cover set",
                                  );
                              }}
                            />
                          </div>
                        </div>

                        <div className="min-w-0">
                          <div className="mb-2 font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
                            Inner photos ({photos.length}) — number = order ·
                            “in gallery” = also shown in the All-frames grid
                          </div>
                          {photos.length > 0 && (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                              {photos.map((p, i) => (
                                <div
                                  key={p.id}
                                  className="rounded-xl border border-line bg-bg/50 p-1.5"
                                >
                                  <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-bg">
                                    {p.image_url && (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={thumb(p.image_url)}
                                        alt=""
                                        loading="lazy"
                                        className="h-full w-full object-cover"
                                      />
                                    )}
                                    <button
                                      onClick={() =>
                                        act(
                                          () =>
                                            sb!
                                              .from("event_photos")
                                              .delete()
                                              .eq("id", p.id),
                                          "Photo removed",
                                        )
                                      }
                                      className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white transition hover:bg-red-600"
                                      aria-label="Remove photo"
                                    >
                                      <Icon name="x" className="h-3 w-3" />
                                    </button>
                                  </div>
                                  <div className="mt-1.5 flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      defaultValue={p.sort_order ?? i}
                                      onBlur={(e) =>
                                        Number(e.target.value) !==
                                          (p.sort_order ?? i) &&
                                        act(
                                          () =>
                                            sb!
                                              .from("event_photos")
                                              .update({
                                                sort_order: Number(
                                                  e.target.value,
                                                ),
                                              })
                                              .eq("id", p.id),
                                          "Order saved",
                                        )
                                      }
                                      className={`${input} h-7 w-14 px-2 py-0 text-xs`}
                                      aria-label="Order"
                                    />
                                    <Toggle
                                      on={p.in_gallery !== false}
                                      onClick={() =>
                                        act(
                                          () =>
                                            sb!
                                              .from("event_photos")
                                              .update({
                                                in_gallery: !(
                                                  p.in_gallery !== false
                                                ),
                                              })
                                              .eq("id", p.id),
                                          p.in_gallery !== false
                                            ? "Removed from gallery"
                                            : "Added to gallery",
                                        )
                                      }
                                      onLabel="Gallery"
                                      offLabel="Event only"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="mt-3">
                            <StagedDrop
                              label="Add inner photos"
                              hint="Pick several at once — preview, then confirm"
                              onUpload={(files) =>
                                uploadMany(files, `events/${ev.slug}`, (u, i) =>
                                  sb!.from("event_photos").insert({
                                    event_id: ev.id,
                                    image_url: u,
                                    sort_order: photos.length + i,
                                  }),
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                        <a
                          href={`/events/${ev.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline"
                        >
                          View page{" "}
                          <Icon name="external" className="h-3.5 w-3.5" />
                        </a>
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                `Delete “${ev.title}” and all its photos?`,
                              )
                            )
                              act(
                                () =>
                                  sb!.from("events").delete().eq("id", ev.id),
                                "Event deleted",
                              );
                          }}
                          className={btnDanger}
                        >
                          <Icon name="trash" /> Delete event
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        }}
      </Sortable>
    </div>
  );

  const renderGallery = () => {
    // event photos flow into the public gallery automatically — show them here too
    const evPhotos = events
      .flatMap((ev) =>
        (eventPhotos[ev.id] || [])
          .filter((p) => p.image_url)
          .map((p) => ({ p, ev })),
      )
      .sort((a, b) =>
        (b.p.created_at || "").localeCompare(a.p.created_at || ""),
      ); // newest first
    const evUrls = new Set(evPhotos.map(({ p }) => p.image_url));
    // gallery copies that only exist to put an event photo in the sphere
    const isSphereCopy = (g: Gal) => !!g.image_url && evUrls.has(g.image_url);
    const sphereCopy = (url: string | null) =>
      gallery.find((g) => g.image_url === url && g.in_sphere);
    const list = gallery.filter((g) =>
      galFilter === "all"
        ? !isSphereCopy(g)
        : galFilter === "sphere"
          ? g.in_sphere
          : galFilter === "grid"
            ? !g.in_sphere && g.visible
            : galFilter === "hidden"
              ? !g.visible && !isSphereCopy(g)
              : false,
    );
    const evList = evPhotos.filter(({ p }) =>
      galFilter === "all" || galFilter === "events"
        ? true
        : galFilter === "grid"
          ? p.in_gallery !== false
          : galFilter === "hidden"
            ? p.in_gallery === false
            : false,
    );
    return (
      <div className="space-y-5">
        <Panel
          title="Add frames"
          hint="New uploads start as “grid only”. Turn on “Sphere” for the ~12–20 frames you want in the rotating 3D sphere. Photos added to an event appear here automatically (marked “Event”) and in the public gallery."
        >
          <StagedDrop
            label="Drop photos here or click to choose"
            hint="Preview them, then confirm — optimised automatically"
            onUpload={(files) =>
              uploadMany(files, "gallery", (u, i) =>
                sb!.from("gallery").insert({
                  image_url: u,
                  title: files[i].name.replace(/\.[^.]+$/, ""),
                  visible: true,
                  in_sphere: false,
                  sort_order: gallery.length + i,
                }),
              )
            }
          />
        </Panel>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              [
                "all",
                `All (${gallery.filter((g) => !isSphereCopy(g)).length + evPhotos.length})`,
              ],
              ["sphere", `In sphere (${sphereCount})`],
              ["grid", "Grid only"],
              ["events", `Event photos (${evPhotos.length})`],
              ["hidden", "Hidden"],
            ] as ["all" | "sphere" | "grid" | "events" | "hidden", string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setGalFilter(id)}
              className={`rounded-full border px-4 py-1.5 text-xs transition-colors ${galFilter === id ? "border-accent bg-accent text-onaccent" : "border-line text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <datalist id="event-titles">
          {events.map((e) => (
            <option key={e.id} value={e.title} />
          ))}
        </datalist>

        {list.length === 0 && evList.length === 0 ? (
          <Empty
            icon="image"
            title="Nothing here"
            text="Upload photos above, or switch the filter."
          />
        ) : (
          <div className="space-y-4">
            {evList.length > 0 && (
              <>
                <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2 pt-2">
                  <h3 className="font-serif text-lg">
                    From events{" "}
                    <span className="text-sm text-dim">({evList.length})</span>
                  </h3>
                  <span className="text-xs text-dim">
                    Added automatically whenever you upload photos to an event
                  </span>
                </div>
                <motion.div
                  layout
                  className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
                >
                  {evList.map(({ p, ev }) => {
                    const shown = p.in_gallery !== false;
                    const copy = sphereCopy(p.image_url);
                    return (
                      <motion.div
                        layout
                        key={`ep-${p.id}`}
                        className="overflow-hidden rounded-2xl border border-line bg-surface/70"
                      >
                        <div className="relative aspect-[4/3] bg-bg">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumb(p.image_url)}
                            alt=""
                            loading="lazy"
                            className={`h-full w-full object-cover transition-opacity ${shown ? "" : "opacity-40"}`}
                          />
                          <div className="absolute left-2 top-2 flex max-w-[85%] gap-1.5">
                            <span className="truncate rounded-full bg-accent px-2 py-0.5 text-[.58rem] font-bold uppercase tracking-wider text-onaccent">
                              Event · {ev.title}
                            </span>
                            {copy && (
                              <span className="rounded-full bg-black/65 px-2 py-0.5 text-[.58rem] uppercase tracking-wider text-accent backdrop-blur">
                                Sphere
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              if (
                                confirm(
                                  "Delete this photo from the event (and the gallery)?",
                                )
                              )
                                act(async () => {
                                  if (copy)
                                    await sb!
                                      .from("gallery")
                                      .delete()
                                      .eq("id", copy.id);
                                  return sb!
                                    .from("event_photos")
                                    .delete()
                                    .eq("id", p.id);
                                }, "Photo deleted");
                            }}
                            className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white transition hover:bg-red-600"
                            aria-label="Delete photo"
                          >
                            <Icon name="trash" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="space-y-2 p-3">
                          <input
                            defaultValue={p.caption || ""}
                            placeholder={`Caption (default: ${ev.title})`}
                            onBlur={(e) =>
                              e.target.value !== (p.caption || "") &&
                              act(() =>
                                sb!
                                  .from("event_photos")
                                  .update({ caption: e.target.value || null })
                                  .eq("id", p.id),
                              )
                            }
                            className={input}
                            aria-label="Caption"
                          />
                          <div className="text-xs text-dim">
                            From the event “{ev.title}” — manage the event under
                            Events.
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <Toggle
                              on={!!copy}
                              onClick={() =>
                                act(
                                  () =>
                                    copy
                                      ? sb!
                                          .from("gallery")
                                          .delete()
                                          .eq("id", copy.id)
                                      : sb!.from("gallery").insert({
                                          image_url: p.image_url,
                                          title: p.caption || ev.title,
                                          event: ev.title,
                                          // must be visible: the public can only read visible gallery rows
                                          visible: true,
                                          in_sphere: true,
                                          sort_order: gallery.length,
                                        }),
                                  copy
                                    ? "Removed from sphere"
                                    : "Added to sphere",
                                )
                              }
                              onLabel="Sphere"
                              offLabel="Grid only"
                              icon="globe"
                            />
                            <Toggle
                              on={shown}
                              onClick={() =>
                                act(
                                  () =>
                                    sb!
                                      .from("event_photos")
                                      .update({ in_gallery: !shown })
                                      .eq("id", p.id),
                                  shown
                                    ? "Hidden from gallery"
                                    : "Shown in gallery",
                                )
                              }
                              onLabel="Visible"
                              offLabel="Hidden"
                              icon={shown ? "eye" : "eyeoff"}
                            />
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </>
            )}
            {list.length > 0 && (
              <>
                <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2 pt-2">
                  <h3 className="font-serif text-lg">
                    Gallery uploads{" "}
                    <span className="text-sm text-dim">({list.length})</span>
                  </h3>
                  <span className="text-xs text-dim">
                    Uploaded here in the Gallery section
                  </span>
                </div>
                <motion.div
                  layout
                  className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
                >
                  {list.map((g) => (
                    <motion.div
                      layout
                      key={g.id}
                      className="overflow-hidden rounded-2xl border border-line bg-surface/70"
                    >
                      <div className="relative aspect-[4/3] bg-bg">
                        {g.image_url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumb(g.image_url)}
                            alt=""
                            loading="lazy"
                            className={`h-full w-full object-cover transition-opacity ${g.visible ? "" : "opacity-40"}`}
                          />
                        )}
                        <div className="absolute left-2 top-2 flex gap-1.5">
                          {g.in_sphere && (
                            <span className="rounded-full bg-black/65 px-2 py-0.5 text-[.58rem] uppercase tracking-wider text-accent backdrop-blur">
                              Sphere
                            </span>
                          )}
                          {!g.visible && (
                            <span className="rounded-full bg-black/65 px-2 py-0.5 text-[.58rem] uppercase tracking-wider text-white/70 backdrop-blur">
                              Hidden
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            if (confirm("Delete this frame from the gallery?"))
                              act(
                                () =>
                                  sb!.from("gallery").delete().eq("id", g.id),
                                "Frame deleted",
                              );
                          }}
                          className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white transition hover:bg-red-600"
                          aria-label="Delete frame"
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2 p-3">
                        <input
                          defaultValue={g.title || ""}
                          placeholder="Title"
                          onBlur={(e) =>
                            e.target.value !== (g.title || "") &&
                            act(() =>
                              sb!
                                .from("gallery")
                                .update({ title: e.target.value })
                                .eq("id", g.id),
                            )
                          }
                          className={input}
                          aria-label="Title"
                        />
                        <div className="grid grid-cols-[1fr_76px] gap-2">
                          <input
                            defaultValue={g.author || ""}
                            placeholder="Photographer"
                            onBlur={(e) =>
                              e.target.value !== (g.author || "") &&
                              act(() =>
                                sb!
                                  .from("gallery")
                                  .update({ author: e.target.value })
                                  .eq("id", g.id),
                              )
                            }
                            className={input}
                            aria-label="Photographer"
                          />
                          <input
                            defaultValue={g.year || ""}
                            placeholder="Year"
                            onBlur={(e) =>
                              e.target.value !== (g.year || "") &&
                              act(() =>
                                sb!
                                  .from("gallery")
                                  .update({ year: e.target.value })
                                  .eq("id", g.id),
                              )
                            }
                            className={input}
                            aria-label="Year"
                          />
                        </div>
                        <input
                          list="event-titles"
                          defaultValue={g.event || ""}
                          placeholder="Event (blank = general frame)"
                          onBlur={(e) =>
                            e.target.value !== (g.event || "") &&
                            act(() =>
                              sb!
                                .from("gallery")
                                .update({ event: e.target.value })
                                .eq("id", g.id),
                            )
                          }
                          className={input}
                          aria-label="Event"
                        />
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="number"
                            defaultValue={g.sort_order ?? 0}
                            onBlur={(e) =>
                              Number(e.target.value) !== (g.sort_order ?? 0) &&
                              act(
                                () =>
                                  sb!
                                    .from("gallery")
                                    .update({
                                      sort_order: Number(e.target.value),
                                    })
                                    .eq("id", g.id),
                                "Order saved",
                              )
                            }
                            className={`${input} w-16`}
                            aria-label="Order"
                            title="Order"
                          />
                          <Toggle
                            on={!!g.in_sphere}
                            onClick={() =>
                              act(
                                () =>
                                  sb!
                                    .from("gallery")
                                    .update({ in_sphere: !g.in_sphere })
                                    .eq("id", g.id),
                                g.in_sphere
                                  ? "Removed from sphere"
                                  : "Added to sphere",
                              )
                            }
                            onLabel="Sphere"
                            offLabel="Grid only"
                            icon="globe"
                          />
                          <Toggle
                            on={g.visible}
                            onClick={() =>
                              act(
                                () =>
                                  sb!
                                    .from("gallery")
                                    .update({ visible: !g.visible })
                                    .eq("id", g.id),
                                g.visible ? "Hidden" : "Visible",
                              )
                            }
                            onLabel="Visible"
                            offLabel="Hidden"
                            icon={g.visible ? "eye" : "eyeoff"}
                          />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPeople = (kind: "committee" | "advisors") => {
    const sessions = sessionsIn(committee);
    const latest = sessions[0] ?? sessionYears()[1];
    const activeSession =
      comSession && sessions.includes(comSession) ? comSession : latest;
    const list =
      kind === "committee"
        ? committee.filter((p) => rowSession(p, latest) === activeSession)
        : advisors;
    return (
      <div className="space-y-5">
        <Panel
          title={
            kind === "committee" ? "Add a committee member" : "Add an advisor"
          }
        >
          <ConfirmForm
            noun={kind === "committee" ? "committee member" : "advisor"}
            cta={kind === "committee" ? "Add to committee" : "Add advisor"}
            onConfirm={(f, form) => addPerson(kind, f, form)}
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          >
            <input
              name="name"
              required
              placeholder="Name *"
              className={input}
            />
            <Sel
              key={
                kind === "committee"
                  ? `committee-role-${(newCommitteeSession ?? activeSession) > 2026 ? "current" : "historical"}`
                  : "advisor-role"
              }
              name="role"
              required
              defaultValue=""
              options={kind === "committee" ? COMMITTEE_ROLES : ADVISOR_ROLES}
              disabledOptions={
                kind === "committee" && (newCommitteeSession ?? activeSession) > 2026
                  ? HISTORICAL_COMMITTEE_ROLES
                  : []
              }
              placeholder="Select role *"
              aria-label="Role"
            />
            {kind === "committee" && (
              <SessionInput
                name="year"
                required
                onValueChange={setNewCommitteeSession}
              />
            )}
            {kind === "advisors" && (
              <Sel
                name="dept"
                defaultValue=""
                options={DEPARTMENTS}
                placeholder="Department"
                aria-label="Department"
              />
            )}
            <label className="flex items-center gap-2 text-xs text-muted sm:col-span-2 xl:col-span-3">
              Photo{" "}
              <input
                name="photo"
                type="file"
                accept="image/*"
                aria-label="Photo"
                className="text-xs"
              />
            </label>
          </ConfirmForm>
        </Panel>

        {kind === "committee" && sessions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
              Session
            </span>
            {sessions.map((y) => (
              <button
                key={y}
                onClick={() => setComSession(y)}
                className={`rounded-full border px-4 py-1.5 text-xs transition-colors ${y === activeSession ? "border-accent bg-accent text-onaccent" : "border-line text-muted hover:text-ink"}`}
              >
                {sessionLabel(y)} (
                {committee.filter((p) => rowSession(p, latest) === y).length})
              </button>
            ))}
          </div>
        )}

        {list.length === 0 ? (
          <Empty
            icon={kind === "committee" ? "badge" : "person"}
            title="Nobody here yet"
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {list.map((p) => (
              <div
                key={p.id}
                className="overflow-hidden rounded-2xl border border-line bg-surface/70"
              >
                <label className="group relative block aspect-[4/5] cursor-pointer overflow-hidden bg-bg">
                  {p.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumb(p.photo_url)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center font-serif text-3xl text-muted">
                      {initials(p.name)}
                    </span>
                  )}
                  <span className="absolute inset-0 grid place-items-center bg-black/55 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="flex items-center gap-1.5">
                      <Icon name="upload" /> Change photo
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.currentTarget.value = "";
                      if (!f) return;
                      setBusy("Uploading photo…");
                      const u = await upload(f, kind, 1000);
                      setBusy(null);
                      if (u)
                        act(
                          () =>
                            sb!
                              .from(kind)
                              .update({ photo_url: u })
                              .eq("id", p.id),
                          "Photo updated",
                        );
                    }}
                  />
                </label>
                <div className="space-y-2 p-3">
                  <input
                    defaultValue={p.name}
                    onBlur={(e) =>
                      e.target.value !== p.name &&
                      act(() =>
                        sb!
                          .from(kind)
                          .update({ name: e.target.value })
                          .eq("id", p.id),
                      )
                    }
                    className={input}
                    aria-label="Name"
                  />
                  <Sel
                    defaultValue={p.role}
                    current={p.role}
                    options={
                      kind === "committee" ? COMMITTEE_ROLES : ADVISOR_ROLES
                    }
                    disabledOptions={
                      kind === "committee" && rowSession(p, latest) > 2026
                        ? HISTORICAL_COMMITTEE_ROLES
                        : []
                    }
                    onChange={(e) =>
                      act(
                        () =>
                          sb!
                            .from(kind)
                            .update({ role: e.target.value })
                            .eq("id", p.id),
                        "Role updated",
                      )
                    }
                    aria-label="Role"
                  />
                  {kind === "committee" && (
                    <SessionInput
                      key={`s${p.id}${p.year}`}
                      defaultValue={sessionLabel(rowSession(p, latest))}
                      onSave={(_, y) =>
                        act(
                          () =>
                            sb!
                              .from("committee")
                              .update({ year: y })
                              .eq("id", p.id),
                          "Session updated",
                        )
                      }
                    />
                  )}
                  {kind === "advisors" && (
                    <Sel
                      defaultValue={p.dept || ""}
                      current={p.dept}
                      options={DEPARTMENTS}
                      placeholder="Department"
                      onChange={(e) =>
                        act(
                          () =>
                            sb!
                              .from("advisors")
                              .update({ dept: e.target.value || null })
                              .eq("id", p.id),
                          "Department updated",
                        )
                      }
                      aria-label="Department"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="number"
                      defaultValue={p.sort_order ?? 0}
                      onBlur={(e) =>
                        Number(e.target.value) !== (p.sort_order ?? 0) &&
                        act(
                          () =>
                            sb!
                              .from(kind)
                              .update({ sort_order: Number(e.target.value) })
                              .eq("id", p.id),
                          "Order saved",
                        )
                      }
                      className={`${input} w-20`}
                      title="Order"
                      aria-label="Order"
                    />
                    <button
                      onClick={() => {
                        if (confirm(`Remove ${p.name}?`))
                          act(
                            () => sb!.from(kind).delete().eq("id", p.id),
                            "Removed",
                          );
                      }}
                      className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-red-400/50 hover:text-red-300"
                      aria-label="Remove"
                    >
                      <Icon name="trash" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderSite = () => {
    if (!settings) return null;
    const c = settings.contact;
    const field = (
      name: string,
      label: string,
      placeholder = "",
      type = "text",
    ) => (
      <label className="block">
        <span className="mb-1 block font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
          {label}
        </span>
        <input
          name={name}
          type={type}
          defaultValue={c[name] || ""}
          placeholder={placeholder}
          className={input}
        />
      </label>
    );
    return (
      <div className="space-y-5">
        <Panel
          title="Home slideshow"
          hint="Photos in the full-screen hero on the home page. Wide landscape shots work best."
        >
          {settings.hero_images.length > 0 && (
            <>
              <p className="mb-2 flex items-center gap-1.5 text-xs text-dim">
                <Icon name="grip" className="h-3.5 w-3.5" /> Drag a photo to
                change its position — slide 1 shows first on the home page.
              </p>
              <Sortable
                items={settings.hero_images}
                getId={(url) => url}
                onReorder={reorderSlides}
                grid
                className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
              >
                {(url, i, h) => (
                  <div
                    {...h.attributes}
                    {...h.listeners}
                    className={`relative aspect-video cursor-grab touch-none select-none overflow-hidden rounded-xl border active:cursor-grabbing ${h.dragging ? "border-accent" : "border-line"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb(url)}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className="pointer-events-none h-full w-full object-cover"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[.55rem] text-white">
                      {i + 1}
                    </span>
                    <span className="absolute bottom-1.5 left-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white">
                      <Icon name="grip" className="h-3.5 w-3.5" />
                    </span>
                    <button
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() =>
                        act(
                          () =>
                            sb!
                              .from("site_settings")
                              .update({
                                hero_images: settings.hero_images.filter(
                                  (_, k) => k !== i,
                                ),
                              })
                              .eq("id", 1),
                          "Slide removed",
                        )
                      }
                      className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white transition hover:bg-red-600"
                      aria-label="Remove slide"
                    >
                      <Icon name="x" className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </Sortable>
            </>
          )}
          <StagedDrop
            label="Add slides"
            hint="Preview, then confirm — optimised automatically (up to 2400px wide)"
            onUpload={async (files) => {
              const urls = [...settings.hero_images];
              for (let i = 0; i < files.length; i++) {
                setBusy(`Uploading slide ${i + 1} of ${files.length}…`);
                const u = await upload(files[i], "hero", 2400);
                if (u) urls.push(u);
              }
              setBusy(null);
              act(
                () =>
                  sb!
                    .from("site_settings")
                    .update({ hero_images: urls })
                    .eq("id", 1),
                "Slideshow updated",
              );
            }}
          />
        </Panel>

        <Panel
          title="Home page numbers"
          hint={`“Active members” counts approved members automatically (${approved.length} right now). Set the other three — add “+” for values like “20+”.`}
        >
          <form
            key={JSON.stringify(settings.stats)}
            onSubmit={saveStats}
            className="grid gap-3 sm:grid-cols-4 sm:items-end"
          >
            {[
              ["exhibitions", "Exhibitions", "14"],
              ["workshops", "Workshops", "20"],
              ["photowalks", "Photowalks held", "180"],
            ].map(([k, l, ph]) => (
              <label key={k} className="block">
                <span className="mb-1 block font-mono text-[.56rem] uppercase tracking-[.16em] text-dim">
                  {l}
                </span>
                <input
                  name={k}
                  defaultValue={settings.stats[k] || ""}
                  placeholder={ph}
                  className={input}
                />
              </label>
            ))}
            <button className={btnPrimary}>Save numbers</button>
          </form>
        </Panel>

        <Panel
          title="About text"
          hint="The paragraph under “Who we are” on the home page."
        >
          <textarea
            key={settings.about_text || "about"}
            defaultValue={settings.about_text || ""}
            rows={5}
            onBlur={(e) =>
              e.target.value !== (settings.about_text || "") &&
              act(
                () =>
                  sb!
                    .from("site_settings")
                    .update({ about_text: e.target.value })
                    .eq("id", 1),
                "About text saved",
              )
            }
            className={`${input} resize-y`}
          />
          <p className="mt-2 text-xs text-dim">
            Saves automatically when you click away.
          </p>
        </Panel>

        <Panel
          title="Contact, social & membership"
          hint="Shown on the Contact page, the footer and the application form."
        >
          <form
            key={JSON.stringify(c)}
            onSubmit={saveContact}
            className="space-y-5"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {field("email", "Email", "justps@just.edu.bd", "email")}
              {field("phone", "Phone", "+880 1XXX-XXXXXX")}
              {field(
                "address",
                "Address",
                "Student Activity Center, JUST, Jashore 7408",
              )}
              {field("hours", "Office hours", "Sun – Thu · 10:00 AM – 5:00 PM")}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {field(
                "facebook",
                "Facebook URL",
                "https://facebook.com/…",
                "url",
              )}
              {field(
                "instagram",
                "Instagram URL",
                "https://instagram.com/…",
                "url",
              )}
              {field("youtube", "YouTube URL", "https://youtube.com/…", "url")}
              {field(
                "linkedin",
                "LinkedIn URL",
                "https://linkedin.com/…",
                "url",
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {field("fee", "Membership fee", "৳150")}
              {field("bkash", "bKash number for fees", "01XXXXXXXXX")}
            </div>
            <button className={btnPrimary}>Save contact details</button>
          </form>
        </Panel>
      </div>
    );
  };

  const renderAchievements = () => (
    <div className="space-y-5">
      <Panel
        title="Add an achievement"
        hint="Shown on the Achievements page, grouped by year. The photo is optimised automatically before upload."
      >
        <ConfirmForm
          noun="achievement"
          cta="Add achievement"
          onConfirm={addAchievement}
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          <input
            name="title"
            required
            placeholder="Title * (e.g. National Photography Contest)"
            className={input}
          />
          <input
            name="award"
            placeholder="Award (e.g. 1st Prize)"
            className={input}
          />
          <input
            name="winner"
            placeholder="Winner / member"
            className={input}
          />
          <input
            name="organizer"
            placeholder="Organised by"
            className={input}
          />
          <input
            name="year"
            inputMode="numeric"
            placeholder="Year (e.g. 2025)"
            className={input}
          />
          <label className="flex items-center gap-2 text-xs text-muted">
            Photo{" "}
            <input
              name="photo"
              type="file"
              accept="image/*"
              aria-label="Photo"
              className="max-w-[190px] text-xs"
            />
          </label>
          <textarea
            name="description"
            rows={2}
            placeholder="Short description (optional)"
            className={`${input} resize-y sm:col-span-2 xl:col-span-3`}
          />
        </ConfirmForm>
      </Panel>

      {achievements.length === 0 ? (
        <Empty
          icon="trophy"
          title="No achievements yet"
          text="Add your first award above — it appears on the public Achievements page."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {achievements.map((a) => {
            const upd = (patch: Record<string, unknown>, ok = "Saved") =>
              act(
                () => sb!.from("achievements").update(patch).eq("id", a.id),
                ok,
              );
            return (
              <div
                key={a.id}
                className="overflow-hidden rounded-2xl border border-line bg-surface/70"
              >
                <label className="group relative block aspect-[16/10] cursor-pointer overflow-hidden bg-bg">
                  {a.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumb(a.image_url)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center text-xs text-dim">
                      No photo
                    </span>
                  )}
                  {a.award && (
                    <span className="absolute left-2 top-2 rounded-full bg-accent px-2.5 py-0.5 text-[.62rem] font-bold uppercase tracking-wider text-onaccent">
                      {a.award}
                    </span>
                  )}
                  <span className="absolute inset-0 grid place-items-center bg-black/55 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="flex items-center gap-1.5">
                      <Icon name="upload" />{" "}
                      {a.image_url ? "Change photo" : "Add photo"}
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.currentTarget.value = "";
                      if (!f) return;
                      setBusy("Uploading photo…");
                      const u = await upload(f, "achievements", 1920);
                      setBusy(null);
                      if (u) upd({ image_url: u }, "Photo updated");
                    }}
                  />
                </label>
                <div className="space-y-2 p-3">
                  <input
                    defaultValue={a.title}
                    onBlur={(e) =>
                      e.target.value !== a.title &&
                      upd({ title: e.target.value })
                    }
                    className={input}
                    aria-label="Title"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      defaultValue={a.award || ""}
                      placeholder="Award"
                      onBlur={(e) =>
                        e.target.value !== (a.award || "") &&
                        upd({ award: e.target.value || null })
                      }
                      className={input}
                      aria-label="Award"
                    />
                    <input
                      defaultValue={a.year || ""}
                      placeholder="Year"
                      onBlur={(e) =>
                        e.target.value !== (a.year || "") &&
                        upd({ year: e.target.value || null })
                      }
                      className={input}
                      aria-label="Year"
                    />
                  </div>
                  <input
                    defaultValue={a.winner || ""}
                    placeholder="Winner"
                    onBlur={(e) =>
                      e.target.value !== (a.winner || "") &&
                      upd({ winner: e.target.value || null })
                    }
                    className={input}
                    aria-label="Winner"
                  />
                  <input
                    defaultValue={a.organizer || ""}
                    placeholder="Organised by"
                    onBlur={(e) =>
                      e.target.value !== (a.organizer || "") &&
                      upd({ organizer: e.target.value || null })
                    }
                    className={input}
                    aria-label="Organiser"
                  />
                  <textarea
                    defaultValue={a.description || ""}
                    rows={2}
                    placeholder="Description"
                    onBlur={(e) =>
                      e.target.value !== (a.description || "") &&
                      upd({ description: e.target.value || null })
                    }
                    className={`${input} resize-y`}
                    aria-label="Description"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="number"
                      defaultValue={a.sort_order ?? 0}
                      onBlur={(e) =>
                        Number(e.target.value) !== (a.sort_order ?? 0) &&
                        upd(
                          { sort_order: Number(e.target.value) },
                          "Order saved",
                        )
                      }
                      className={`${input} w-20`}
                      title="Order"
                      aria-label="Order"
                    />
                    <button
                      onClick={() => {
                        if (confirm(`Delete “${a.title}”?`))
                          act(
                            () =>
                              sb!.from("achievements").delete().eq("id", a.id),
                            "Achievement deleted",
                          );
                      }}
                      className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-red-400/50 hover:text-red-300"
                      aria-label="Delete achievement"
                    >
                      <Icon name="trash" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderSection = () => {
    switch (section) {
      case "overview":
        return renderOverview();
      case "applications":
        return renderApplications();
      case "members":
        return renderMembers();
      case "messages":
        return renderMessages();
      case "committee":
        return renderPeople("committee");
      case "advisors":
        return renderPeople("advisors");
      case "events":
        return renderEvents();
      case "gallery":
        return renderGallery();
      case "site":
        return renderSite();
      case "achievements":
        return renderAchievements();
    }
  };

  const navList = (layoutKey: string) => (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
      {GROUPS.map((g) => (
        <div key={g}>
          <div className="px-3 pb-2 font-mono text-[.56rem] uppercase tracking-[.2em] text-dim">
            {g}
          </div>
          {NAV.filter((n) => n.group === g).map((n) => {
            const on = section === n.id;
            const badge =
              n.id === "applications"
                ? pending.length
                : n.id === "messages"
                  ? unread
                  : 0;
            return (
              <button
                key={n.id}
                onClick={() => go(n.id)}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${on ? "text-ink" : "text-muted hover:bg-surface hover:text-ink"}`}
              >
                {on && (
                  <motion.span
                    layoutId={`nav-active-${layoutKey}`}
                    className="absolute inset-0 rounded-xl border border-accent/30 bg-accent/10"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <Icon
                  name={n.icon}
                  className={`relative h-[18px] w-[18px] ${on ? "text-accent" : ""}`}
                />
                <span className="relative flex-1 text-left">{n.label}</span>
                {badge > 0 && (
                  <span className="relative rounded-full bg-accent px-2 py-0.5 text-[.62rem] font-semibold text-onaccent">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const sidebarFooter = (
    <div className="border-t border-line p-4">
      <div className="truncate text-xs text-muted">{session.user.email}</div>
      <div className="mt-3 flex gap-2">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className={`${btnGhost} flex-1 px-3 py-1.5 text-xs`}
        >
          <Icon name="external" className="h-3.5 w-3.5" /> Site
        </a>
        <button
          onClick={() => sb!.auth.signOut()}
          className={`${btnGhost} flex-1 px-3 py-1.5 text-xs`}
        >
          <Icon name="logout" className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );

  const brand = (
    <div className="flex items-center gap-3 px-6 py-5">
      <Logo className="h-8 text-accent" />
      <div>
        <div className="font-serif text-lg leading-none">JUSTPS</div>
        <div className="mt-1 font-mono text-[.52rem] uppercase tracking-[.2em] text-dim">
          Admin
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg text-ink lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-bg2 lg:flex">
        {brand}
        {navList("desk")}
        {sidebarFooter}
      </aside>

      {/* top bar (mobile/tablet) */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-bg/90 px-4 py-3 backdrop-blur lg:hidden">
        <button
          onClick={() => setDrawer(true)}
          className="relative grid h-10 w-10 place-items-center rounded-lg border border-line"
          aria-label="Open menu"
        >
          <Icon name="menu" className="h-5 w-5" />
          {pending.length + unread > 0 && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent" />
          )}
        </button>
        <div className="font-serif text-lg">{META[section].title}</div>
        <Avatar
          src={null}
          name={session.user.email || "A"}
          className="h-9 w-9"
        />
      </div>

      {/* drawer (mobile/tablet) */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.32, ease: EASE }}
              className="fixed inset-y-0 left-0 z-50 flex w-[82vw] max-w-[300px] flex-col border-r border-line bg-bg2 lg:hidden"
            >
              <div className="flex items-center justify-between pr-3">
                {brand}
                <button
                  onClick={() => setDrawer(false)}
                  className="grid h-9 w-9 place-items-center rounded-full border border-line"
                  aria-label="Close menu"
                >
                  <Icon name="x" />
                </button>
              </div>
              {navList("drawer")}
              {sidebarFooter}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* content */}
      <main className="min-w-0 px-4 pb-16 pt-6 sm:px-8 lg:px-10 lg:pt-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
          <div>
            <h1 className="hidden font-serif text-3xl sm:text-4xl lg:block">
              {META[section].title}
            </h1>
            <p className="mt-1 max-w-[70ch] text-sm text-muted">
              {META[section].desc}
            </p>
          </div>
          <AnimatePresence>
            {busy && (
              <motion.span
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs text-accent"
              >
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />{" "}
                {busy}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            {renderSection()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* toasts */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[200] flex w-[min(92vw,360px)] flex-col gap-2">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.25 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur ${
                t.kind === "ok"
                  ? "border-emerald-400/30 bg-emerald-950/85 text-emerald-100"
                  : "border-red-400/30 bg-red-950/85 text-red-100"
              }`}
            >
              <Icon
                name={t.kind === "ok" ? "check" : "x"}
                className="mt-0.5 h-4 w-4 flex-none"
              />
              <span>{t.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Center({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="w-full max-w-sm rounded-3xl border border-line bg-surface/80 p-7 text-center shadow-2xl backdrop-blur sm:text-left"
      >
        {children}
      </motion.div>
    </div>
  );
}
