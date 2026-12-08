/* Server-side client for the Google Apps Script backend
   (scripts/contact-apps-script.gs). Never import this from a client file:
   it reads CONTACT_SECRET. */

export type BackendResult<T = unknown> = { ok: boolean; error?: string } & T;

export async function callBackend<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
  timeoutMs = 10000,
): Promise<BackendResult<T>> {
  const url = process.env.CONTACT_SCRIPT_URL;
  if (!url) return { ok: false, error: "not-configured" } as BackendResult<T>;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...payload, action, secret: process.env.CONTACT_SECRET ?? "" }),
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = (await res.json().catch(() => ({}))) as BackendResult<T>;
    if (!res.ok) return { ok: false, error: `http-${res.status}` } as BackendResult<T>;
    return data;
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "timeout" : "unreachable" } as BackendResult<T>;
  }
}
