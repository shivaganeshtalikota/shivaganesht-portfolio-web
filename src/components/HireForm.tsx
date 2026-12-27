"use client";

import { useEffect, useRef, useState } from "react";
import { WhatsAppButton } from "@/components/ContactButtons";
import { captureSource, getSource, track } from "@/lib/track";

const NEEDS = ["New website", "Redesign", "Online store", "Web app / AI", "Not sure yet"];
const BUDGETS = ["Under ₹15k", "₹15k to ₹40k", "₹40k to ₹1L", "₹1L+", "Not sure"];

const FIELD =
  "w-full rounded-[var(--radius-sm)] border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-3 text-[16px] text-[var(--ink)] outline-none transition-colors duration-200 placeholder:text-[var(--ink-3)] focus:border-[var(--ink-2)] aria-[invalid=true]:border-[var(--accent)]";
const LABEL = "mb-1.5 block text-[14px] text-[var(--ink-2)]";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Errors = Partial<Record<"name" | "phone" | "email", string>>;

function Chips({
  label,
  options,
  value,
  onChange,
  line = false,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  // one swipeable row on phones, so the button below stays within reach
  line?: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={LABEL}>{label}</legend>
      <div className={line ? "-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" : "flex flex-wrap gap-2"}>
        {options.map((o) => {
          const on = value === o;
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? "" : o)}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-[14px] transition-all duration-200 active:scale-[0.97] ${
                on
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border-[var(--rule-strong)] text-[var(--ink)] hover:border-[var(--ink-3)]"
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* The quote form. Two fields are enough to send it; the rest is optional.

   Name, number and email come first, inside a real <form>, with the plain
   name/id/autocomplete values that phones and Instagram's own browser look
   for when they offer to fill in someone's saved details. The boxes aren't
   controlled by React: whatever is in them when the button is pressed is what
   gets sent, however it got there.

   `at` tells two forms on one page apart, in ids and in the numbers. */
export function HireForm({
  email,
  whatsapp,
  at = "top",
  button = "Get my free quote",
}: {
  email: string;
  whatsapp: boolean;
  at?: "top" | "end";
  button?: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const started = useRef(false);
  const [need, setNeed] = useState("");
  const [budget, setBudget] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [sent, setSent] = useState({ name: "", business: "" });
  const id = (k: string) => (at === "top" ? k : `${k}-${at}`);

  useEffect(() => captureSource(), []);

  const begin = () => {
    if (started.current) return;
    started.current = true;
    track("form_start", { form: at === "top" ? "hire" : `hire-${at}` });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.current || state === "sending") return;
    begin();
    const fd = new FormData(form.current);
    const v = (k: string) => String(fd.get(k) ?? "").trim();
    const name = v("name");
    const phone = v("phone");
    const mail = v("email");

    const found: Errors = {};
    if (name.length < 2) found.name = "Your name, please";
    if (phone.replace(/\D/g, "").length < 10) found.phone = "Your full number, so I can reach you";
    if (mail && !EMAIL_RE.test(mail)) found.email = "Check this email, or leave it empty";
    setErrors(found);
    const first = (["name", "phone", "email"] as const).find((k) => found[k]);
    if (first) {
      form.current.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
      track("form_error", { form: "hire", field: first });
      return;
    }

    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: "Hire: website / app",
          name,
          email: mail,
          phone,
          organisation: v("organization"),
          need,
          budget,
          message: v("message"),
          botcheck: fd.get("botcheck") === "on",
          source: getSource(),
          page: window.location.pathname + window.location.search,
        }),
        signal: AbortSignal.timeout(20000),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (!res.ok || !data.ok) throw new Error("rejected");
      setSent({ name, business: v("organization") });
      setState("sent");
      track("generate_lead", { form: "hire", need: need || "unspecified", budget: budget || "unspecified" });
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div data-hire-form className="surface p-8 text-center md:p-10" role="status">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <h3 className="t-3 mt-6 text-[26px] leading-tight">Got it, {sent.name.split(" ")[0]}.</h3>
        <p className="mx-auto mt-3 max-w-[40ch] text-[16px] leading-relaxed text-[var(--ink-2)]">
          I&apos;ll message you on WhatsApp within 24 hours to set up a quick call, then send a written quote.
        </p>
        {whatsapp && (
          <div className="mt-7">
            <WhatsAppButton
              place="form-sent"
              className="px-6 py-3.5 text-[15.5px]"
              message={`Hi Shiva, I'm ${sent.name}${sent.business ? ` from ${sent.business}` : ""}. I just asked for a quote on your page${need ? ` (${need})` : ""}.`}
            >
              Want a faster reply? WhatsApp me
            </WhatsAppButton>
          </div>
        )}
      </div>
    );
  }

  const field = (k: keyof Errors) => ({
    id: id(k),
    name: k,
    "aria-invalid": Boolean(errors[k]),
    "aria-describedby": errors[k] ? `${id(k)}-error` : undefined,
    onInput: () => errors[k] && setErrors((x) => ({ ...x, [k]: undefined })),
  });
  const err = (k: keyof Errors) =>
    errors[k] ? (
      <span id={`${id(k)}-error`} className="mt-1.5 block text-[13px] text-[var(--accent)]">
        {errors[k]}
      </span>
    ) : null;

  return (
    <form
      ref={form}
      data-hire-form
      onSubmit={submit}
      onFocus={begin}
      noValidate
      autoComplete="on"
      method="post"
      action="/api/contact"
      className="surface grid gap-3.5 p-4 sm:gap-4 sm:p-7"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id("name")} className={LABEL}>
            Your name
          </label>
          <input {...field("name")} className={FIELD} type="text" autoComplete="name" autoCapitalize="words" required />
          {err("name")}
        </div>
        <div>
          <label htmlFor={id("phone")} className={LABEL}>
            WhatsApp number
          </label>
          <input
            {...field("phone")}
            className={FIELD}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="10-digit mobile number"
            required
          />
          {err("phone")}
        </div>
      </div>

      <Chips label="What do you need?" options={NEEDS} value={need} onChange={setNeed} line />

      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-2 py-1 text-[14px] text-[var(--ink-2)] hover:text-[var(--ink)]">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden className="transition-transform duration-300 group-open:rotate-45">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add email, business or budget <span className="text-[var(--ink-3)]">(optional)</span>
        </summary>
        <div className="mt-4 grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={id("email")} className={LABEL}>
                Email
              </label>
              <input {...field("email")} className={FIELD} type="email" inputMode="email" autoComplete="email" />
              {err("email")}
            </div>
            <div>
              <label htmlFor={id("organization")} className={LABEL}>
                Business name
              </label>
              <input id={id("organization")} name="organization" className={FIELD} type="text" autoComplete="organization" />
            </div>
          </div>
          <Chips label="Rough budget" options={BUDGETS} value={budget} onChange={setBudget} />
          <div>
            <label htmlFor={id("message")} className={LABEL}>
              Anything else?
            </label>
            <textarea
              id={id("message")}
              name="message"
              className={`${FIELD} min-h-[96px] resize-y`}
              placeholder="Your current site if you have one, what you sell, when you'd like it live."
            />
          </div>
        </div>
      </details>

      <input type="checkbox" name="botcheck" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      <button
        type="submit"
        disabled={state === "sending"}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-8 py-4 text-[16.5px] font-medium text-[var(--accent-ink)] transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : button}
        {state !== "sending" && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 12h15M13 6l6 6-6 6" />
          </svg>
        )}
      </button>

      {state === "error" && (
        <p className="rounded-[var(--radius-sm)] border border-[var(--accent)] bg-[var(--accent-wash)] p-4 text-[14.5px] text-[var(--ink)]" role="alert">
          That didn&apos;t go through. Please try once more, or email me at{" "}
          <a className="underline" href={`mailto:${email}?subject=Website%20project`}>
            {email}
          </a>
          .
        </p>
      )}

      {whatsapp && (
        <WhatsAppButton
          place={at === "top" ? "form" : `form-${at}`}
          className="w-full px-6 py-3.5 text-[15.5px]"
        >
          Or ask me on WhatsApp
        </WhatsAppButton>
      )}
      <p className="text-center text-[13px] leading-relaxed text-[var(--ink-3)]">
        Free, no obligation, no spam. Your number is only used to reply to you.
      </p>
    </form>
  );
}
