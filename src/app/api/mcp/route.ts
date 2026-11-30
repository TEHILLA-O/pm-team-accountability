import { approveDraft } from "@/lib/actions";
import { decideMcp, decideWrite } from "@/lib/access";
import { recordAudit } from "@/lib/audit";
import { handleMcp, mcpToolNames } from "@/lib/mcp";
import { clientIp, fail, guard, jsonError, parseJson, sessionFromRequest } from "@/lib/http";
import { runPipeline, currentReport } from "@/lib/pipeline";
import { McpEnvelope } from "@/lib/schemas";
import { blockerBoard, personView, reminderView, teamView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const WRITE_TOOLS = new Set(["run_deadline_check", "approve_reminder"]);

export async function GET(request: Request) {
  try {
    const gate = await guard(request, "read");
    if (gate instanceof Response) return gate;
    const decision = decideMcp(process.env, request.headers.get("x-api-key"), request.headers.get("authorization"));
    if (!decision.ok) return jsonError(decision.status, decision.error);
    return Response.json({
      name: "team-accountability",
      protocol: "mcp",
      tools: mcpToolNames(),
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const gate = await guard(request, "read");
    if (gate instanceof Response) return gate;
    const body = await parseJson(request, McpEnvelope);
    const decision = decideMcp(process.env, request.headers.get("x-api-key"), request.headers.get("authorization"));
    if (!decision.ok) return jsonError(decision.status, decision.error);
    const tool = String((body.params as { name?: string } | undefined)?.name ?? "");
    if (WRITE_TOOLS.has(tool)) {
      const write = decideWrite(process.env, sessionFromRequest(request), request.headers.get("x-api-key"), request.headers.get("authorization"), "lead");
      if (!write.ok) return jsonError(write.status, write.error);
    }
    const response = await handleMcp(body, {
      listCommitments: async () => (await teamView()).rows,
      runCheck: () => runPipeline(),
      listBlockers: () => blockerBoard(),
      listDrafts: () => reminderView(),
      weeklyReport: () => currentReport(),
      personSummary: (personId) => personView(personId),
      approveReminder: (id) => approveDraft(id),
    });
    if (WRITE_TOOLS.has(tool) && response.status < 400) {
      await recordAudit({
        actor: decision.actor,
        role: decision.role,
        action: tool === "approve_reminder" ? "reminder_approved" : "pipeline_run",
        detail: "mcp",
        ip: clientIp(request),
      });
    }
    return Response.json(response.body, { status: response.status });
  } catch (error) {
    return fail(error);
  }
}
