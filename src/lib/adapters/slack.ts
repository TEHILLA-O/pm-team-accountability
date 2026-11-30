export function slackIsLive(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.SLACK_BOT_TOKEN && env.SLACK_CHANNEL_ID);
}

export async function postSlackMessage(
  text: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ ok: true; mocked: boolean } | { ok: false; error: string }> {
  if (!slackIsLive(env)) return { ok: true, mocked: true };
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      "content-type": "application/json; charset=utf-8",
      authorization: `Bearer ${env.SLACK_BOT_TOKEN}`,
    },
    body: JSON.stringify({ channel: env.SLACK_CHANNEL_ID, text }),
  });
  const payload = (await response.json()) as { ok?: boolean; error?: string };
  if (!response.ok || payload.ok === false) {
    return { ok: false, error: payload.error ? `Slack refused the message (${payload.error}).` : "Slack refused the message." };
  }
  return { ok: true, mocked: false };
}
