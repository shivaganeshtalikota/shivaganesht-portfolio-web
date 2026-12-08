"use client";

import { useRef, useState } from "react";

const BOX =
  "w-full rounded-[var(--radius-md)] border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-3.5 text-center font-[family-name:var(--font-mono)] text-[22px] tracking-[0.4em] text-[var(--ink)] outline-none transition-all focus:border-[var(--accent)] focus:ring-[3px] focus:ring-[var(--accent-wash)]";

export function AdminLogin({ configured }: { configured: boolean }) {
  const [pin, setPin] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const codeRef = useRef<HTMLInputElement>(null);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy) return;
    if (pin.length < 4 || code.length !== 6) {
      setError("Enter your PIN and the 6-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, code }),
      });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (d.ok) {
        window.location.reload();
        return;
      }
      setError(
        d.error === "locked"
          ? "Too many tries. Wait 15 minutes and try again."
          : d.error === "not-configured"
            ? "Admin isn't set up on this deployment yet."
            : "That PIN and code don't match. Codes change every 30 seconds.",
      );
      setCode("");
    } catch {
      setError("Couldn't reach the server. Check your connection.");
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-[100svh] place-items-center px-5 py-16">
      <form onSubmit={submit} className="surface w-full max-w-[400px] p-8">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--ink)] text-[var(--bg)]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
        </div>
        <h1 className="mt-5 text-center font-[family-name:var(--font-serif)] text-[32px] leading-none">Admin</h1>
        <p className="mt-2 text-center text-[14px] text-[var(--ink-3)]">PIN, then your authenticator code.</p>
        {!configured && (
          <p className="mt-5 rounded-[var(--radius-sm)] bg-[var(--accent-wash)] p-3 text-[13.5px]">
            Admin environment variables are missing on this deployment.
          </p>
        )}
        <label className="mt-7 block">
          <span className="mb-2 block text-[13px] text-[var(--ink-2)]">PIN</span>
          <input
            className={BOX}
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            value={pin}
            maxLength={12}
            autoFocus
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              setPin(v);
              if (v.length === 6) codeRef.current?.focus();
            }}
          />
        </label>
        <label className="mt-5 block">
          <span className="mb-2 block text-[13px] text-[var(--ink-2)]">Authenticator code</span>
          <input
            ref={codeRef}
            className={BOX}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            maxLength={6}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(v);
            }}
          />
        </label>
        {error && (
          <p className="mt-5 text-[13.5px] text-[var(--accent)]" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-7 w-full rounded-full bg-[var(--ink)] py-3.5 text-[15px] text-[var(--bg)] transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          {busy ? "Checking…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
