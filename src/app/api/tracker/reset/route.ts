import { restoreDemo } from "@/lib/actions";
import { mutate } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return mutate(request, "admin", "tracker_reset", async () => {
    await restoreDemo();
    return { status: 200, body: { ok: true } };
  });
}
