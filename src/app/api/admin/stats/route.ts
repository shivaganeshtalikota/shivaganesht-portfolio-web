import { isAdmin } from "@/lib/admin-auth";
import type { Stats } from "@/lib/admin-types";
import { callBackend } from "@/lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isAdmin())) return Response.json({ ok: false, error: "unauthorised" }, { status: 401 });
  const days = Number(new URL(req.url).searchParams.get("days"));
  const r = await callBackend<Stats>("stats", { days: [7, 28, 90].includes(days) ? days : 28 }, 25000);
  if (!r.ok) return Response.json({ ok: false, error: r.error }, { status: 502 });
  return Response.json(r, { headers: { "Cache-Control": "no-store" } });
}
