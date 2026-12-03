"use client";
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { uploadImage } from "@/lib/compress";
import {
  DEPARTMENTS,
  SESSION_HINT,
  parseSession,
  sessionLabel,
} from "@/lib/options";

const PROGRAMS = ["Honours", "Masters", "PhD"];

const EXPERIENCE = [
  "Just curious — no experience yet",
  "Beginner — mostly phone photography",
  "Hobbyist — I shoot regularly",
  "Intermediate — I know manual mode",
  "Advanced — I edit & publish my work",
];
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Don't know"];

const field =
  "w-full rounded-xl border border-line bg-bg/60 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-dim focus:border-accent focus:bg-bg focus:ring-4 focus:ring-accent/10";
const lbl =
  "mb-1.5 block font-mono text-[.58rem] uppercase tracking-[.16em] text-muted";

function Step({ n, title }: { n: string; title: string }) {
  return (
    <div className="mb-4 mt-9 flex items-center gap-3 first:mt-0">
      <span className="font-mono text-[.62rem] tracking-[.2em] text-accent">
        {n}
      </span>
      <span className="font-mono text-[.62rem] uppercase tracking-[.2em] text-ink">
        {title}
      </span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

function Field({
  label,
  children,
  span,
}: {
  label: string;
  children: ReactNode;
  span?: boolean;
}) {
  return (
    <label className={`block ${span ? "sm:col-span-2" : ""}`}>
      <span className={lbl}>{label}</span>
      {children}
    </label>
  );
}

/** Typed academic session, e.g. 2025-26 — anything else is rejected with a message. */
function SessionField() {
  const [err, setErr] = useState(false);
  const check = (el: HTMLInputElement) => {
    const v = el.value.trim();
    const bad = !!v && !parseSession(v);
    el.setCustomValidity(bad ? SESSION_HINT : "");
    setErr(bad);
  };
  return (
    <>
      <input
        name="session"
        type="text"
        required
        inputMode="text"
        maxLength={9}
        placeholder="e.g. 2025-26"
        title={SESSION_HINT}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={err}
        onInput={(e) => check(e.currentTarget)}
        onInvalid={(e) => check(e.currentTarget)}
        onBlur={(e) => {
          const y = parseSession(e.currentTarget.value);
          if (y) e.currentTarget.value = sessionLabel(y);
        }}
        className={`${field} ${err ? "!border-red-400 focus:!ring-red-400/20" : ""}`}
      />
      {err && (
        <span className="mt-1.5 block text-xs text-red-500">
          Write it like 2025-26
        </span>
      )}
    </>
  );
}

function Select({
  name,
  options,
  placeholder,
}: {
  name: string;
  options: string[];
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select
        name={name}
        required
        defaultValue=""
        className={`${field} cursor-pointer appearance-none pr-10`}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default function JoinForm({
  fee,
  bkash,
}: {
  fee: string;
  bkash: string;
}) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [pay, setPay] = useState<"cash" | "bkash">("cash");
  const [stage, setStage] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const photoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const pick = (f?: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file (JPG or PNG).");
      return;
    }
    setError("");
    setPhoto(f);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    pick(e.dataTransfer.files?.[0]);
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("company")) return; // honeypot
    if (!photo) {
      setError("Please add your photo — it goes on your member ID.");
      photoRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setError("");
    const name = String(f.get("full_name") || "").trim();
    try {
      if (
        !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ) {
        setDone(name);
        return;
      }
      const sb = createClient();
      setStage("Optimising your photo…");
      const photo_url = await uploadImage(sb, photo, "members", 900);
      setStage("Sending your application…");
      const row: Record<string, unknown> = {
        full_name: name,
        student_id: String(f.get("student_id") || "").trim(),
        department: String(f.get("department") || ""),
        session:
          sessionLabel(parseSession(String(f.get("session") || ""))) || null,
        program: String(f.get("program") || "") || null,
        experience: String(f.get("experience") || ""),
        blood_group: String(f.get("blood_group") || ""),
        email: String(f.get("email") || "").trim(),
        phone: String(f.get("phone") || "").trim(),
        facebook: String(f.get("facebook") || "").trim(),
        motivation: String(f.get("motivation") || "").trim(),
        payment_method: pay,
        payment_ref: String(f.get("payment_ref") || "").trim() || null,
        photo_url,
        status: "pending",
      };
      let { error: insErr } = await sb.from("members").insert(row);
      // before supabase/upgrade_v3.sql is run there is no "program" column — keep the level in "interest"
      if (insErr && /program/i.test(insErr.message)) {
        const { program, ...rest } = row;
        ({ error: insErr } = await sb
          .from("members")
          .insert({ ...rest, interest: program }));
      }
      if (insErr) throw insErr;
      form.reset();
      setPhoto(null);
      setDone(name);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(
        (err as { message?: string })?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setStage(null);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-accent/50 bg-surface p-5 shadow-[0_0_0_6px_rgb(var(--c-accent)/0.08),0_40px_90px_-40px_rgba(0,0,0,.6)] sm:p-10">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-accent" />
      <AnimatePresence mode="wait">
        {done !== null ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
            className="flex flex-col items-center py-12 text-center"
          >
            <svg
              viewBox="0 0 64 64"
              className="h-20 w-20 text-accent"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <motion.circle
                cx="32"
                cy="32"
                r="28"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7 }}
              />
              <motion.path
                d="M20 33l8 8 16-17"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: 0.55 }}
              />
            </svg>
            <h2 className="mt-6 font-serif text-3xl">
              Application received{done ? `, ${done.split(" ")[0]}` : ""}!
            </h2>
            <p className="mt-3 max-w-[40ch] text-sm text-muted">
              The committee will verify your details and payment, then reach you
              by email. Welcome to the frame.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-onaccent"
              >
                Back home
              </Link>
              <Link
                href="/gallery"
                className="rounded-full border border-line px-6 py-3 text-sm text-ink hover:border-accent"
              >
                Browse the gallery
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={submit}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <span className="label block">Become a member</span>
                <h2 className="mt-1 font-serif text-3xl sm:text-4xl">
                  Membership application
                </h2>
              </div>
              <span className="rounded-full bg-accent/10 px-3 py-1 font-mono text-[.6rem] uppercase tracking-[.18em] text-accent">
                ~3 min
              </span>
            </div>
            <input
              type="text"
              name="company"
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
              aria-hidden
            />

            <Step n="01" title="Identity" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name *">
                <input
                  name="full_name"
                  required
                  autoComplete="name"
                  placeholder="Your full name"
                  className={field}
                />
              </Field>
              <Field label="Student ID *">
                <input
                  name="student_id"
                  required
                  inputMode="numeric"
                  placeholder="e.g. 200101"
                  className={field}
                />
              </Field>
              <Field label="Department *" span>
                <Select
                  name="department"
                  options={DEPARTMENTS}
                  placeholder="Select your department"
                />
              </Field>
              <Field label="Academic session *">
                <SessionField />
              </Field>
              <Field label="Degree level *">
                <Select
                  name="program"
                  options={PROGRAMS}
                  placeholder="Select your degree"
                />
              </Field>
              <Field label="Photography experience *">
                <Select
                  name="experience"
                  options={EXPERIENCE}
                  placeholder="Select level"
                />
              </Field>
              <Field label="Blood group *">
                <Select
                  name="blood_group"
                  options={BLOOD}
                  placeholder="Select group"
                />
              </Field>
            </div>

            <Step n="02" title="Contact" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email address *">
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="University email preferred"
                  className={field}
                />
              </Field>
              <Field label="Phone number *">
                <input
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="+880 1XXX-XXXXXX"
                  className={field}
                />
              </Field>
              <Field label="Facebook profile link *" span>
                <input
                  name="facebook"
                  type="url"
                  required
                  placeholder="https://facebook.com/yourprofile"
                  className={field}
                />
              </Field>
            </div>

            <Step n="03" title="Your photo *" />
            <div ref={photoRef}>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={onDrop}
                className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors duration-300 ${
                  drag
                    ? "border-accent bg-accent/10"
                    : "border-line hover:border-accent/60 hover:bg-bg/40"
                }`}
              >
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => pick(e.target.files?.[0])}
                />
                {preview ? (
                  <div className="flex items-center gap-4 text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview}
                      alt="Your photo"
                      className="h-20 w-20 rounded-full object-cover ring-2 ring-accent ring-offset-2 ring-offset-surface"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm text-ink">
                        {photo?.name}
                      </div>
                      <div className="mt-0.5 text-xs text-muted">
                        {photo
                          ? `${(photo.size / 1024 / 1024).toFixed(1)} MB · `
                          : ""}
                        tap to change
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <svg
                      viewBox="0 0 24 24"
                      className="h-7 w-7 text-accent"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                      <circle cx="12" cy="13" r="3.5" />
                    </svg>
                    <span className="font-mono text-[.62rem] uppercase tracking-[.16em] text-ink">
                      Take a photo or choose from gallery
                    </span>
                    <span className="text-xs text-muted">
                      A clear face photo for your member ID — drag & drop works
                      too
                    </span>
                  </>
                )}
              </label>
            </div>

            <Step n="04" title="Why JUSTPS? *" />
            <textarea
              name="motivation"
              required
              rows={4}
              placeholder="Tell us what you want to create with us…"
              className={`${field} resize-y`}
            />

            <Step n="05" title="Payment *" />
            <p className="mb-3 text-xs text-muted">
              Membership fee is <span className="text-accent">{fee}</span> —
              covers orientation, ID card & year-round events.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  [
                    "cash",
                    "Cash",
                    "M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
                  ],
                  ["bkash", "bKash", "M7 3h10v18H7zM11 18h2"],
                ] as const
              ).map(([id, label, d]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPay(id)}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors duration-300 ${
                    pay === id
                      ? "border-accent bg-accent/10 text-ink"
                      : "border-line text-muted hover:border-accent/50"
                  }`}
                >
                  <span
                    className={`grid h-4 w-4 place-items-center rounded-full border ${pay === id ? "border-accent" : "border-line"}`}
                  >
                    {pay === id && (
                      <span className="h-2 w-2 rounded-full bg-accent" />
                    )}
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <path d={d} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {label}
                </button>
              ))}
            </div>
            <AnimatePresence initial={false}>
              {pay === "bkash" ? (
                <motion.div
                  key="bk"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 rounded-xl border border-line bg-bg/50 p-4 text-sm">
                    <p className="text-muted">
                      Send <span className="text-ink">{fee}</span> via bKash
                      (Send Money) to{" "}
                      <span className="font-mono text-accent">
                        {bkash || "the number the committee shares"}
                      </span>
                      , then enter the transaction ID.
                    </p>
                    <input
                      name="payment_ref"
                      required
                      placeholder="Transaction ID, e.g. 9A7B6C5D"
                      className={`${field} mt-3`}
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="cash"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 rounded-xl border border-line bg-bg/50 p-4 text-sm">
                    <p className="text-muted">
                      Pay <span className="text-ink">{fee}</span> in cash to a
                      committee member, then write who you paid.
                    </p>
                    <label className="mt-3 block">
                      <span className={lbl}>Paid to *</span>
                      <input
                        name="payment_ref"
                        required
                        placeholder="Name of the committee member you paid"
                        className={field}
                      />
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <p className="mt-5 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!!stage}
              className="group mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-ink px-6 py-4 font-mono text-[.66rem] font-semibold uppercase tracking-[.22em] text-bg transition hover:bg-accent hover:text-onaccent disabled:opacity-60"
            >
              {stage ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  {stage}
                </>
              ) : (
                <>
                  Submit application{" "}
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </>
              )}
            </button>
            <p className="mt-3 text-center font-mono text-[.55rem] uppercase tracking-[.16em] text-dim">
              Reviewed within a few days — we&apos;ll reach out by email
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
