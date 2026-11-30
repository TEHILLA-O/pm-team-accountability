import { raiseBlocker } from "@/lib/actions";
import { mutate, parseJson, readJson } from "@/lib/http";
import { BlockerBody } from "@/lib/schemas";
import { blockerBoard } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return readJson(request, () => blockerBoard());
}

export function POST(request: Request) {
  return mutate(request, "lead", "blocker_raised", async () => {
    const body = await parseJson(request, BlockerBody);
    const result = await raiseBlocker(body);
    return { status: result.ok ? 201 : 400, body: result, detail: result.ok ? result.id : undefined };
  });
}
