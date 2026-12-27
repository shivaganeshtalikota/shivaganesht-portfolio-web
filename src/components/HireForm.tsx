"use client";

import { useEffect, useState } from "react";
import { WhatsAppButton } from "@/components/ContactButtons";
import { captureSource, getSource, track } from "@/lib/track";

const NEEDS = ["New website", "Redesign", "Online store", "Web app / AI", "Not sure yet"];
const BUDGETS = ["Under ₹15k", "₹15k to ₹40k", "₹40k to ₹1L", "₹1L+", "Not sure"];

const FIELD =
  "w-full rounded-[var(--radius-sm)] border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-3 text-[16px] text-[var(--ink)] outline-none transition-all duration-200 placeholder:text-[var(--ink-3)] focus:border-[var(--accent)] focus:ring-[3px] focus:ring-[var(--accent-wash)]";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Chips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-[14px] text-[var(--ink-2)]">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o;
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? "" : o)}
              className={`rounded-full border px-4 py-2 text-[14px] transition-all duration-200 active:scale-[0.97] ${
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

export function HireForm({ email, whatsapp }: { email: string; whatsapp: boolean }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [mail, setMail] = useState("");
  const [biz, setBiz] = useState("");
  const [need, setNeed] = useState("");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");
  const [honey, setHoney] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [touched, setTouched] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => captureSource(), []);

  const digits = phone.replace(/\D/g, "");
  const errors = {
    name: name.trim().length < 2 ? "Your name, please" : "",
    phone: digits.length < 10 ? "A 10-digit number, so I can reach you" : "",
    mail: !EMAIL_RE.test(mail.trim()) ? "A valid email" : "",
  };
  const valid = !errors.name && !errors.phone && !errors.mail;

  const begin = () => {
    if (started) return;
    setStarted(true);
    track("form_start", { form: "hire" });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid || state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: "Hire: website / app",
          name: name.trim(),
          email: mail.trim(),
          phone: phone.trim(),
          organisation: biz.trim(),
          need,
          budget,
          message: message.trim(),
          botcheck: honey,
          source: getSource(),
          page: window.location.pathname + window.location.search,
        }),
        signal: AbortSignal.timeout(20000),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (!res.ok || !data.ok) throw new Error("rejected");
      setState("sent");
      track("generate_lead", { form: "hire", need: need || "unspecified", budget: budget || "unspecified" });
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div className="surface p-8 text-center md:p-12" role="status">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <h3 className="t-3 mt-6 text-[26px] leading-tight">Got it, {name.trim().split(" ")[0]}.</h3>
        <p className="mx-auto mt-3 max-w-[40ch] text-[16px] leading-relaxed text-[var(--ink-2)]">
          I&apos;ll message you on WhatsApp or email within 24 hours to set up a quick call. Have a look at what your
          competitors&apos; sites do well and badly, it makes the call more useful.
        </p>
        <div className="mt-7" hidden={!whatsapp}>
          <WhatsAppButton
            place="form-sent"
            className="px-6 py-3.5 text-[15.5px]"
            message={`Hi Shiva, I'm ${name.trim()}${biz.trim() ? ` from ${biz.trim()}` : ""}. I just asked for a quote on your page${need ? ` (${need})` : ""}.`}
          >
            Want a faster reply? WhatsApp me
          </WhatsAppButton>
        </div>
      </div>
    );
  }

  const err = (k: keyof typeof errors) =>
    touched && errors[k] ? <span className="mt-1.5 block text-[13px] text-[var(--accent)]">{errors[k]}</span> : null;

  return (
    <form onSubmit={submit} onFocus={begin} noValidate className="surface grid gap-6 p-6 md:p-10">
      <Chips label="What do you need?" options={NEEDS} value={need} onChange={setNeed} />

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-[14px] text-[var(--ink-2)]">Your name</span>
          <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          {err("name")}
        </label>
        <label className="block">
          <span className="mb-2 block text-[14px] text-[var(--ink-2)]">WhatsApp number</span>
          <input
            className={FIELD}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91"
            required
          />
          {err("phone")}
        </label>
        <label className="block">
          <span className="mb-2 block text-[14px] text-[var(--ink-2)]">Email</span>
          <input
            className={FIELD}
            value={mail}
            onChange={(e) => setMail(e.target.value)}
            type="email"
            inputMode="email"
            autoComplete="email"
            required
          />
          {err("mail")}
        </label>
        <label className="block">
          <span className="mb-2 block text-[14px] text-[var(--ink-2)]">
            Business name <span className="text-[var(--ink-3)]">(optional)</span>
          </span>
          <input className={FIELD} value={biz} onChange={(e) => setBiz(e.target.value)} autoComplete="organization" />
        </label>
      </div>

      <Chips label="Rough budget" options={BUDGETS} value={budget} onChange={setBudget} />

      <label className="block">
        <span className="mb-2 block text-[14px] text-[var(--ink-2)]">
          Anything else? <span className="text-[var(--ink-3)]">(optional)</span>
        </span>
        <textarea
          className={`${FIELD} min-h-[110px] resize-y`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Your current site if you have one, what you sell, when you'd like it live."
        />
      </label>

      <input
        type="checkbox"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="hidden"
        checked={honey}
        onChange={(e) => setHoney(e.target.checked)}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-8 py-4 text-[16px] font-medium text-[var(--accent-ink)] transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
        >
          {state === "sending" ? "Sending…" : "Get my free quote"}
          {state !== "sending" && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          )}
        </button>
        <p className="text-[13.5px] leading-relaxed text-[var(--ink-3)]">
          Free, no obligation. Reply within 24 hours.
        </p>
      </div>

      {state === "error" && (
        <p className="rounded-[var(--radius-sm)] border border-[var(--accent)] bg-[var(--accent-wash)] p-4 text-[14.5px] text-[var(--ink)]" role="alert">
          That didn&apos;t go through. Please try once more, or email me at{" "}
          <a className="underline" href={`mailto:${email}?subject=Website%20project`}>
            {email}
          </a>
          .
        </p>
      )}
    </form>
  );
}
