import { importClickUp } from "@/lib/actions";
import { mutate } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return mutate(request, "admin", "tracker_pull", async () => {
    const result = await importClickUp();
    return { status: result.ok ? 200 : 400, body: result };
  });
}
