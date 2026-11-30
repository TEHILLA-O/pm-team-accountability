import { restoreDemo } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST() {
  restoreDemo();
  return Response.json({ ok: true });
}
