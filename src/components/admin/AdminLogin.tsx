"use client";

import { useEffect, useRef, useState } from "react";

const BOX =
  "w-full rounded-[var(--radius-md)] border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-3.5 text-center font-[family-name:var(--font-mono)] text-[22px] tracking-[0.4em] text-[var(--ink)] outline-none transition-all focus:border-[var(--ink-3)]";
const MAIN_BTN =
  "mt-7 w-full rounded-full bg-[var(--ink)] py-3.5 text-[15px] text-[var(--bg)] transition-opacity hover:opacity-85 disabled:opacity-50";
const LINK =
  "text-[13.5px] text-[var(--ink-2)] underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors hover:text-[var(--ink)] disabled:no-underline disabled:opacity-60";

const ERRORS: Record<string, string> = {
  invalid: "That didn't match. Try again.",
  locked: "Too many tries. Wait 15 minutes, or use Forgot PIN.",
  paused: "Too many wrong tries today, so this is paused. Use Forgot PIN to get back in.",
  "reset-needed": "The saved sign-in can't be read any more. Use Forgot PIN to set a new one.",
  "not-configured": "Admin isn't set up on this deployment yet.",
  backend: "Couldn't reach the sign-in service. Try again in a minute.",
  "bad-code": "That code is wrong or has expired.",
  "just-sent": "A code was sent less than a minute ago. Check your inbox and junk folder.",
  "too-many-emails": "Too many codes asked for today. Use the last one, or try again later.",
  mail: "The email couldn't be sent. Try again in a minute.",
};

type Reply = { ok?: boolean; error?: string; message?: string; signedIn?: boolean };

async function post(url: string, body: object): Promise<Reply> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await res.json().catch(() => ({}))) as Reply;
  } catch {
    return { ok: false, error: "offline" };
  }
}

const explain = (r: Reply) =>
  r.message ??
  (r.error === "offline" ? "Couldn't reach the server. Check your connection." : ERRORS[r.error ?? ""]) ??
  "Something went wrong. Try again.";

const digits = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

const masked = (email: string) => {
  const [name, host] = email.split("@");
  return `${name.slice(0, 2)}•••${name.slice(-1)}@${host}`;
};

function Field({ label, hint, ...props }: { label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className="mt-5 block">
      <span className="mb-2 block text-[13px] text-[var(--ink-2)]">{label}</span>
      <input className={BOX} inputMode="numeric" {...props} />
      {hint && <span className="mt-1.5 block text-[12.5px] text-[var(--ink-3)]">{hint}</span>}
    </label>
  );
}

function Shell({ title, sub, children, onSubmit }: { title: string; sub: React.ReactNode; children: React.ReactNode; onSubmit: () => void }) {
  return (
    <main className="grid min-h-[100svh] place-items-center px-5 py-16">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="surface w-full max-w-[400px] p-7 sm:p-8"
      >
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--ink)] text-[var(--bg)]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
        </div>
        <h1 className="mt-5 text-center font-[family-name:var(--font-serif)] text-[32px] leading-none">{title}</h1>
        <p className="mt-2.5 text-center text-[14px] leading-relaxed text-[var(--ink-3)]">{sub}</p>
        {children}
      </form>
    </main>
  );
}

const Problem = ({ text }: { text: string }) =>
  text ? (
    <p className="mt-5 text-[13.5px] leading-relaxed text-[var(--accent)]" role="alert">
      {text}
    </p>
  ) : null;

export function AdminLogin({
  configured,
  hasAuthenticator,
  email,
}: {
  configured: boolean;
  hasAuthenticator: boolean;
  email: string;
}) {
  const [view, setView] = useState<"login" | "forgot" | "reset">("login");
  const [askCode, setAskCode] = useState(hasAuthenticator);
  const [note, setNote] = useState("");

  if (view === "login") {
    return (
      <SignIn
        configured={configured}
        askCode={askCode}
        needCode={() => setAskCode(true)}
        note={note}
        onForgot={() => {
          setNote("");
          setView("forgot");
        }}
      />
    );
  }
  return (
    <Forgot
      sent={view === "reset"}
      onSent={() => setView("reset")}
      onBack={() => setView("login")}
      onChanged={() => {
        setAskCode(true);
        setNote("PIN changed. Sign in with the new one.");
        setView("login");
      }}
      askAuthenticator={askCode}
      email={masked(email)}
    />
  );
}

function SignIn({
  configured,
  askCode,
  needCode,
  note,
  onForgot,
}: {
  configured: boolean;
  askCode: boolean;
  needCode: () => void;
  note: string;
  onForgot: () => void;
}) {
  const [pin, setPin] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (busy) return;
    if (pin.length < 4) return setError("Enter your PIN.");
    if (askCode && code.length !== 6) return setError("Enter the 6-digit code from your authenticator app.");
    setBusy(true);
    setError("");
    const r = await post("/api/admin/login", { pin, ...(askCode ? { code } : {}) });
    if (r.ok) return window.location.reload();
    if (r.error === "need-code") {
      needCode();
      setError("The authenticator is on. Enter its 6-digit code too.");
    } else if (r.error === "invalid") {
      setError(askCode ? "That PIN and code don't match. Codes change every 30 seconds." : "That PIN isn't right.");
      setCode("");
      if (!askCode) setPin("");
    } else setError(explain(r));
    setBusy(false);
  }

  return (
    <Shell title="Admin" sub={note || (askCode ? "PIN, then your authenticator code." : "Enter your PIN.")} onSubmit={submit}>
      {!configured && (
        <p className="mt-5 rounded-[var(--radius-sm)] bg-[var(--accent-wash)] p-3 text-[13.5px]">
          Admin environment variables are missing on this deployment.
        </p>
      )}
      <Field
        label="PIN"
        name="pin"
        type="password"
        autoComplete="current-password"
        maxLength={12}
        autoFocus
        value={pin}
        onChange={(e) => setPin(digits(e.target.value, 12))}
      />
      {askCode && (
        <Field
          label="Authenticator code"
          name="code"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(digits(e.target.value, 6))}
        />
      )}
      <Problem text={error} />
      <button type="submit" disabled={busy} className={MAIN_BTN}>
        {busy ? "Checking…" : "Sign in"}
      </button>
      <p className="mt-5 text-center">
        <button type="button" className={LINK} onClick={onForgot}>
          Forgot PIN?
        </button>
      </p>
    </Shell>
  );
}

function Forgot({
  sent,
  onSent,
  onBack,
  onChanged,
  askAuthenticator,
  email,
}: {
  sent: boolean;
  onSent: () => void;
  onBack: () => void;
  onChanged: () => void;
  askAuthenticator: boolean;
  email: string;
}) {
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [drop, setDrop] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);
  const pinRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(t);
  }, [wait]);

  async function send() {
    if (busy) return;
    setBusy(true);
    setError("");
    const r = await post("/api/admin/reset", { step: "send" });
    setBusy(false);
    if (r.ok) {
      setCode("");
      setWait(45);
      onSent();
    } else {
      setError(explain(r));
      // a code is already on its way, so let them type it
      if (r.error === "just-sent" || r.error === "too-many-emails") onSent();
    }
  }

  async function confirm() {
    if (busy) return;
    if (code.length !== 6) return setError("Enter the 6-digit code from the email.");
    if (pin.length < 4) return setError("Choose a new PIN of 4 to 12 digits.");
    if (pin !== again) return setError("The two PINs aren't the same.");
    setBusy(true);
    setError("");
    const r = await post("/api/admin/reset", { step: "confirm", code, pin, dropAuthenticator: drop });
    if (r.ok && r.signedIn) return window.location.reload();
    setBusy(false);
    if (r.ok) return onChanged();
    setError(r.error === "paused" ? "Too many codes tried today. Try again tomorrow." : explain(r));
  }

  if (!sent) {
    return (
      <Shell title="Forgot PIN" sub={<>We&apos;ll email a 6-digit code to {email}.</>} onSubmit={send}>
        <Problem text={error} />
        <button type="submit" disabled={busy} className={MAIN_BTN}>
          {busy ? "Sending…" : "Email me a code"}
        </button>
        <p className="mt-5 text-center">
          <button type="button" className={LINK} onClick={onBack}>
            Back to sign in
          </button>
        </p>
      </Shell>
    );
  }

  return (
    <Shell
      title="Set a new PIN"
      sub={<>The code went to {email}. It works for 10 minutes. Check junk if it isn&apos;t there.</>}
      onSubmit={confirm}
    >
      <Field
        label="Code from the email"
        name="reset-code"
        autoComplete="one-time-code"
        maxLength={6}
        autoFocus
        value={code}
        onChange={(e) => {
          const v = digits(e.target.value, 6);
          setCode(v);
          if (v.length === 6 && code.length < 6) pinRef.current?.focus();
        }}
      />
      <Field
        ref={pinRef}
        label="New PIN"
        hint="4 to 12 digits. Six or more is much harder to guess."
        name="new-pin"
        type="password"
        autoComplete="new-password"
        maxLength={12}
        value={pin}
        onChange={(e) => setPin(digits(e.target.value, 12))}
      />
      <Field
        label="New PIN again"
        name="new-pin-again"
        type="password"
        autoComplete="new-password"
        maxLength={12}
        value={again}
        onChange={(e) => setAgain(digits(e.target.value, 12))}
      />
      {askAuthenticator && (
        <label className="mt-5 flex cursor-pointer items-start gap-3 text-[13.5px] leading-snug text-[var(--ink-2)]">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" checked={drop} onChange={(e) => setDrop(e.target.checked)} />
          I&apos;ve lost my authenticator app too. Turn it off so I can set it up again.
        </label>
      )}
      <Problem text={error} />
      <button type="submit" disabled={busy} className={MAIN_BTN}>
        {busy ? "Saving…" : "Save new PIN"}
      </button>
      <p className="mt-5 flex justify-center gap-6">
        <button type="button" className={LINK} onClick={onBack}>
          Back to sign in
        </button>
        <button type="button" className={LINK} onClick={send} disabled={busy || wait > 0}>
          {wait > 0 ? `Send again in ${wait}s` : "Send again"}
        </button>
      </p>
    </Shell>
  );
}
