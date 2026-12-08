import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { callBackend } from "@/lib/backend";
import { STATUSES, type Lead } from "@/lib/admin-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const deny = () => Response.json({ ok: false, error: "unauthorised" }, { status: 401 });

export async function GET() {
  if (!(await isAdmin())) return deny();
  const r = await callBackend<{ leads?: Lead[] }>("leads", {}, 15000);
  if (!r.ok) return Response.json({ ok: false, error: r.error }, { status: 502 });
  return Response.json({ ok: true, leads: r.leads ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return Response.json({ ok: false }, { status: 403 });
  if (!(await isAdmin())) return deny();
  let b: { id?: string; status?: string; notes?: string; value?: string };
  try {
    b = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  if (!b.id || !/^[a-f0-9-]{4,40}$/i.test(b.id)) return Response.json({ ok: false, error: "bad-id" }, { status: 400 });
  if (b.status != null && !(STATUSES as readonly string[]).includes(b.status)) {
    return Response.json({ ok: false, error: "bad-status" }, { status: 400 });
  }
  const r = await callBackend("updateLead", {
    id: b.id,
    ...(b.status != null ? { status: b.status } : {}),
    ...(b.notes != null ? { notes: String(b.notes).slice(0, 5000) } : {}),
    ...(b.value != null ? { value: String(b.value).replace(/[^\d.]/g, "").slice(0, 12) } : {}),
  });
  return Response.json({ ok: r.ok, error: r.error }, { status: r.ok ? 200 : 502 });
}
