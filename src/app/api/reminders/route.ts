import { readJson } from "@/lib/http";
import { reminderView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return readJson(request, () => reminderView());
}
