import { fetchExternal } from "@/lib/fetch";

export type TrackerTask = {
  clickupTaskId: string;
  title: string;
  dueDate: string | null;
  status: "open" | "done";
  assigneeEmail: string | null;
};

type ClickUpTask = {
  id: string;
  name: string;
  due_date: string | null;
  status?: { status?: string; type?: string };
  assignees?: Array<{ email?: string }>;
};

export function clickUpConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.CLICKUP_API_TOKEN && env.CLICKUP_LIST_ID);
}

export function mapClickUpTask(task: ClickUpTask): TrackerTask {
  const statusName = `${task.status?.status ?? ""} ${task.status?.type ?? ""}`.toLowerCase();
  const done = statusName.includes("closed") || statusName.includes("complete") || statusName.includes("done");
  let dueDate: string | null = null;
  if (task.due_date) {
    const ms = Number(task.due_date);
    if (!Number.isNaN(ms)) dueDate = new Date(ms).toISOString().slice(0, 10);
  }
  return {
    clickupTaskId: task.id,
    title: task.name,
    dueDate,
    status: done ? "done" : "open",
    assigneeEmail: task.assignees?.[0]?.email ?? null,
  };
}

export async function pullClickUpTasks(env: NodeJS.ProcessEnv = process.env): Promise<{ ok: true; tasks: TrackerTask[] } | { ok: false; error: string }> {
  if (!clickUpConfigured(env)) {
    return { ok: false, error: "ClickUp is not configured. The demo list is still in use." };
  }
  let response: Response;
  try {
    response = await fetchExternal(`https://api.clickup.com/api/v2/list/${env.CLICKUP_LIST_ID}/task?include_closed=true&subtasks=true`, {
      headers: { Authorization: env.CLICKUP_API_TOKEN ?? "" },
      cache: "no-store",
      idempotent: true,
      retries: 2,
    });
  } catch {
    return { ok: false, error: "ClickUp did not answer in time. Sample data is unchanged." };
  }
  if (!response.ok) {
    return { ok: false, error: `ClickUp did not return tasks (${response.status}). Sample data is unchanged.` };
  }
  const payload = (await response.json()) as { tasks?: ClickUpTask[] };
  return { ok: true, tasks: (payload.tasks ?? []).map(mapClickUpTask) };
}
