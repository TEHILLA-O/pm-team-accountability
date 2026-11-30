import { reminderView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return Response.json(reminderView());
}
