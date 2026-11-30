export type McpDeps = {
  listCommitments: () => unknown | Promise<unknown>;
  runCheck: () => Promise<unknown>;
  listBlockers: () => unknown | Promise<unknown>;
  listDrafts: () => unknown | Promise<unknown>;
  weeklyReport: () => unknown | Promise<unknown>;
  personSummary: (personId: string) => unknown | null | Promise<unknown | null>;
  approveReminder: (id: string, confirm: boolean) => Promise<unknown>;
};

const TOOLS = [
  {
    name: "list_commitments",
    description: "List promises with dates, owners, and whether each one is blocked.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "run_deadline_check",
    description: "Run deadline monitoring and draft kind reminders. Does not send live Slack messages by itself.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_blockers",
    description: "List open and resolved blockers.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_reminder_drafts",
    description: "List reminder drafts that are waiting, sent, or dismissed.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "weekly_report",
    description: "Return the weekly accountability report.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "person_summary",
    description: "Return one person's promises, blockers, and on time record.",
    inputSchema: {
      type: "object",
      properties: { personId: { type: "string" } },
      required: ["personId"],
    },
  },
  {
    name: "approve_reminder",
    description: "Send one reminder draft after a person confirms. Requires confirm true.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" }, confirm: { type: "boolean" } },
      required: ["id", "confirm"],
    },
  },
];

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

function result(id: Rpc["id"], value: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result: value };
}

function failure(id: Rpc["id"], code: number, message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

export async function handleMcp(body: unknown, deps: McpDeps): Promise<{ status: number; body: unknown }> {
  const message = body as Rpc;
  if (!message || typeof message !== "object" || message.jsonrpc !== "2.0" || !message.method) {
    return { status: 400, body: failure(null, -32600, "Invalid request.") };
  }
  const id = message.id ?? null;
  if (message.method === "initialize") {
    return {
      status: 200,
      body: result(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "team-accountability", version: "1.0.0" },
      }),
    };
  }
  if (message.method === "ping") return { status: 200, body: result(id, {}) };
  if (message.method === "tools/list") return { status: 200, body: result(id, { tools: TOOLS }) };
  if (message.method === "notifications/initialized") return { status: 202, body: result(id, {}) };
  if (message.method !== "tools/call") return { status: 200, body: failure(id, -32601, "Method not found.") };

  const params = message.params ?? {};
  const name = String(params.name ?? "");
  const args = (params.arguments ?? {}) as Record<string, unknown>;
  try {
    let payload: unknown;
    if (name === "list_commitments") payload = await deps.listCommitments();
    else if (name === "run_deadline_check") payload = await deps.runCheck();
    else if (name === "list_blockers") payload = await deps.listBlockers();
    else if (name === "list_reminder_drafts") payload = await deps.listDrafts();
    else if (name === "weekly_report") payload = await deps.weeklyReport();
    else if (name === "person_summary") {
      const personId = String(args.personId ?? "");
      payload = await deps.personSummary(personId);
      if (!payload) {
        return {
          status: 200,
          body: result(id, { content: [{ type: "text", text: "Person not found." }], isError: true }),
        };
      }
    } else if (name === "approve_reminder") {
      if (args.confirm !== true) {
        return {
          status: 200,
          body: result(id, { content: [{ type: "text", text: "Approval needs confirm true." }], isError: true }),
        };
      }
      payload = await deps.approveReminder(String(args.id ?? ""), true);
    } else {
      return { status: 200, body: failure(id, -32602, "Unknown tool.") };
    }
    return {
      status: 200,
      body: result(id, { content: [{ type: "text", text: JSON.stringify(payload) }], isError: false }),
    };
  } catch {
    return {
      status: 200,
      body: result(id, { content: [{ type: "text", text: "The tool could not finish." }], isError: true }),
    };
  }
}

export function mcpToolNames(): string[] {
  return TOOLS.map((tool) => tool.name);
}
