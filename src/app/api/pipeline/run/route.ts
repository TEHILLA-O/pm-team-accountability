import { mutate } from "@/lib/http";
import { runPipeline } from "@/lib/pipeline";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function POST(request: Request) {
  return mutate(request, "lead", "pipeline_run", async () => {
    const result = await runPipeline();
    return { status: 200, body: result, detail: `${result.draftsCreated} drafts` };
  });
}
