import { approveDraft } from "@/lib/actions";
import { handleMcp, mcpToolNames } from "@/lib/mcp";
import { runPipeline, currentReport } from "@/lib/pipeline";
import { blockerBoard, personView, reminderView, teamView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return Response.json({
    name: "team-accountability",
    protocol: "mcp",
    tools: mcpToolNames(),
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const response = await handleMcp(body, {
    listCommitments: () => teamView().rows,
    runCheck: () => runPipeline(),
    listBlockers: () => blockerBoard(),
    listDrafts: () => reminderView().drafts,
    weeklyReport: () => currentReport(),
    personSummary: (personId) => personView(personId),
    approveReminder: (id) => approveDraft(id),
  });
  return Response.json(response.body, { status: response.status });
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}
