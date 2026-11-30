import { approveAllDrafts } from "@/lib/actions";
import { mutate } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return mutate(request, "lead", "reminders_approved_all", async () => {
    const result = await approveAllDrafts();
    return { status: 200, body: result, detail: `${result.sent} sent` };
  });
}
