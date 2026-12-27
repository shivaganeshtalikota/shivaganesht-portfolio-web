"use client";

import { useState } from "react";

const CODE_BOX =
  "w-full max-w-[220px] rounded-[var(--radius-sm)] border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2.5 text-center font-[family-name:var(--font-mono)] text-[20px] tracking-[0.35em] text-[var(--ink)] outline-none focus:border-[var(--ink-3)]";
const BTN =
  "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-[14px] transition-all active:scale-[0.97] disabled:opacity-50";
const SOLID = `${BTN} bg-[var(--ink)] text-[var(--bg)] hover:opacity-85`;
const GHOST = `${BTN} border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--fill)]`;

type Setup = { qr: string; key: string; uri: string; draft: string };
type Reply = { ok?: boolean; error?: string } & Partial<Setup>;

const ERRORS: Record<string, string> = {
  "bad-code": "That code didn't match. Wait for the next one and try again.",
  expired: "This QR code is more than 15 minutes old. Start again.",
  "already-on": "An authenticator is already on. Refresh the page.",
  paused: "Too many tries today. Try again tomorrow.",
  backend: "Couldn't save that. Try again in a minute.",
};

async function call(method: "POST" | "PUT" | "DELETE", body: object = {}): Promise<Reply> {
  try {
    const res = await fetch("/api/admin/authenticator", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 401) {
      const d = (await res.json().catch(() => ({}))) as Reply;
      if (d.error === "unauthorised") window.location.reload();
      return d;
    }
    return (await res.json().catch(() => ({}))) as Reply;
  } catch {
    return { ok: false, error: "offline" };
  }
}

export function SecurityTab({
  on,
  setOn,
  say,
}: {
  on: boolean;
  setOn: (v: boolean) => void;
  say: (text: string, bad?: boolean) => void;
}) {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [removing, setRemoving] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(method: "POST" | "PUT" | "DELETE", body: object | undefined, done: (r: Reply) => void) {
    if (busy) return;
    setBusy(true);
    setError("");
    const r = await call(method, body);
    if (r.ok) done(r);
    else setError(ERRORS[r.error ?? ""] ?? "Couldn't reach the server. Try again.");
    setBusy(false);
  }

  const start = () =>
    run("POST", undefined, (r) => {
      setCode("");
      setSetup({ qr: r.qr!, key: r.key!, uri: r.uri!, draft: r.draft! });
    });
  const turnOn = () =>
    run("PUT", { draft: setup?.draft, code }, () => {
      setSetup(null);
      setCode("");
      setOn(true);
      say("Authenticator is on");
    });
  const turnOff = () =>
    run("DELETE", { code }, () => {
      setRemoving(false);
      setCode("");
      setOn(false);
      say("Authenticator is off");
    });

  const codeBox = (label: string) => (
    <label className="block">
      <span className="mb-1.5 block text-[13px] text-[var(--ink-2)]">{label}</span>
      <input
        className={CODE_BOX}
        name="totp"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
      />
    </label>
  );

  return (
    <div className="grid max-w-[760px] gap-6">
      <section className="surface p-6 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-medium">Authenticator app</h2>
          <span
            className={`rounded-full px-3 py-1 text-[12.5px] ${on ? "bg-[#16a34a] text-white" : "bg-[var(--fill-2)] text-[var(--ink-2)]"}`}
          >
            {on ? "On" : "Off"}
          </span>
        </div>

        {on ? (
          <>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--ink-2)]">
              Signing in takes your PIN and a 6-digit code from the app. To move to a new phone, turn this off and set it up again.
            </p>
            {removing ? (
              <form
                className="mt-5 grid gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  turnOff();
                }}
              >
                {codeBox("Current code from the app")}
                <div className="flex gap-2">
                  <button type="submit" className={SOLID} disabled={busy || code.length !== 6}>
                    {busy ? "Checking…" : "Turn off"}
                  </button>
                  <button type="button" className={GHOST} onClick={() => setRemoving(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button type="button" className={`${GHOST} mt-5`} onClick={() => setRemoving(true)}>
                Turn off
              </button>
            )}
          </>
        ) : setup ? (
          <form
            className="mt-5 grid gap-6 md:grid-cols-[220px_1fr]"
            onSubmit={(e) => {
              e.preventDefault();
              turnOn();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} className="rounded-[var(--radius-sm)] bg-white" />
            <ol className="grid content-start gap-5 text-[14.5px] leading-relaxed">
              <li>
                <span className="font-medium">1. Scan the QR code</span> with Google Authenticator, Microsoft Authenticator or
                Authy.
                <span className="mt-1.5 block text-[13px] text-[var(--ink-3)]">
                  On this phone already?{" "}
                  <a href={setup.uri} className="text-[var(--accent)] underline underline-offset-4">
                    Open the app
                  </a>
                  , or type this key in:
                </span>
                <code className="mt-1.5 block select-all break-words font-[family-name:var(--font-mono)] text-[13px] text-[var(--ink-2)]">
                  {setup.key}
                </code>
              </li>
              <li className="grid gap-3">
                <span className="font-medium">2. Type the code it shows</span>
                {codeBox("6-digit code")}
              </li>
              <li className="flex flex-wrap gap-2">
                <button type="submit" className={SOLID} disabled={busy || code.length !== 6}>
                  {busy ? "Checking…" : "Turn on"}
                </button>
                <button type="button" className={GHOST} onClick={() => setSetup(null)}>
                  Cancel
                </button>
              </li>
            </ol>
          </form>
        ) : (
          <>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--ink-2)]">
              Your PIN is the only thing protecting your leads right now. Once this is on, the sign-in page also asks for a
              code from your phone.
            </p>
            <button type="button" className={`${SOLID} mt-5`} onClick={start} disabled={busy}>
              {busy ? "Getting a QR code…" : "Set up"}
            </button>
          </>
        )}
        {error && (
          <p className="mt-4 text-[13.5px] text-[var(--accent)]" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="surface p-6 md:p-7">
        <h2 className="text-[18px] font-medium">Change your PIN</h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--ink-2)]">
          Sign out and choose <span className="font-medium">Forgot PIN?</span> on the sign-in page. A code comes to your email,
          and every other device is signed out when the PIN changes.
        </p>
      </section>
    </div>
  );
}
