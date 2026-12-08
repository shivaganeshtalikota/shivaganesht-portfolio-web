import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { callBackend } from "@/lib/backend";
import { CONFIG_TAG, normalizeConfig } from "@/lib/site-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const deny = () => Response.json({ ok: false, error: "unauthorised" }, { status: 401 });

export async function GET() {
  if (!(await isAdmin())) return deny();
  const r = await callBackend<{ config?: unknown }>("getConfig");
  if (!r.ok) return Response.json({ ok: false, error: r.error }, { status: 502 });
  return Response.json({ ok: true, config: normalizeConfig(r.config) }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  if (!sameOrigin(req)) return Response.json({ ok: false }, { status: 403 });
  if (!(await isAdmin())) return deny();
  let b: { config?: unknown };
  try {
    b = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  const config = normalizeConfig(b.config);
  const r = await callBackend("setConfig", { config });
  if (!r.ok) return Response.json({ ok: false, error: r.error }, { status: 502 });
  // live pages pick up the change on their next visit
  revalidateTag(CONFIG_TAG, { expire: 0 });
  for (const p of ["/", "/projects", "/hire"]) revalidatePath(p);
  return Response.json({ ok: true, config });
}
