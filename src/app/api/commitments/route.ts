import { readJson } from "@/lib/http";
import { teamView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return readJson(request, async () => ({ rows: (await teamView()).rows }));
}
