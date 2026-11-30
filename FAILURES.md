# Known limits

These are the limits of this build, not a list of past outages.

- With `DATABASE_URL` unset, state lives in the server process and, when the disk is writable, in `.data/store.json`. A cold start on Vercel restores the sample studio. Set a free Neon or Supabase Postgres URL and the same rows survive a cold start.
- Postgres writes replace the studio snapshot in one transaction. Two instances that save at the same moment use last write wins. The audit log is append only and is not part of that snapshot.
- Rate limits are counted in memory on each instance. A second serverless instance has its own counter.
- There is no email magic link. Sign in is `ADMIN_PASSWORD` and an optional `LEAD_PASSWORD`, stored as a signed httpOnly cookie. People in the studio are not user accounts. There is no password reset and no SSO.
- When `API_KEY` is set, scripts and the MCP endpoint must send it. The browser does not. A page write uses the session cookie so the key stays off the client. If you set only the API key and no password, the screens stay read only and only the API can write.
- With neither a password nor an API key, every write returns 403 and the banner says the demo is read only. Seeded reminder drafts are already on the page, so the demo can be read without a write.
- `GET /api/report` computes a missing report in memory and does not persist it. A refresh or another write stores it.
- ClickUp is mock until you pull. A live pull maps the first assignee by email onto the studio people, and unknown assignees land on an Unassigned row. Custom fields, comments, and subtask trees are not read. A pull replaces the demo promises.
- Slack auto mode never posts to a live workspace. Auto mode only marks new drafts as sent when Slack is still mocked. Turning it on is a demo control, and it defaults to off. Live Slack posts are not retried, so a timeout cannot send the same note twice.
- Gmail and Google Sheets real modes need a bearer access token you already hold. This app does not run OAuth or refresh a token. Tokens expire, and a failure leaves the local record unsaved.
- Notion publish creates a child page of plain paragraphs. It does not create a database, and the parent page id must already allow the integration.
- Narrative copy uses Gemini, Groq, or OpenAI when a key is set, in that order unless `AI_PROVIDER` picks one. If the call fails, the JSON is the wrong shape, or the wording is punitive, the rule based narrative is kept. Numbers in the report are computed here, not taken from the model.
- Outbound calls time out after about 8 seconds. ClickUp reads retry on a 429 or a 5xx. Slack, Notion, Gmail, Sheets, and the model calls do not retry.
- Sentry is a small server side ingest when `SENTRY_DSN` is set. It is not the full Sentry SDK, it does not upload source maps, and the DSN is not in the client bundle. Browser errors are posted to `/api/client-error` and forwarded from the server.
- Security headers include a content security policy that allows inline scripts and styles because Next.js needs them. HSTS is left to the host on https.
- This app does not accept file uploads. A multipart or binary body is rejected. JSON bodies over 32 KB are rejected.
- CORS is an allow list from `CORS_ORIGINS`. It is never `*`.
- Dates are calendar dates in UTC. A promise due "today" for someone far from UTC can look a day off. A Postgres studio keeps its real dates across midnight. The file demo rebuilds the seed when the day changes so the sample stays current.
- The n8n workflow calls this app over HTTP. It does not send Slack messages. It sends `API_KEY` when that variable is set in n8n.
- The product is English only. Reminder text does not read ClickUp comments.
- Escalation follows the lead link in the seed. The delivery lead has nobody above them, so a flag on their own promise stays with them.
- Tests cover auth, validation, rate limits, the Postgres round trip, and the deadline, reminder, escalation, report, and copy rules. They do not cover pixel layout. `npm audit` is clean at the versions pinned here.
- Screenshots in the README are the seeded Northline Studio demo. `docs/screenshots/before` and `docs/screenshots/after` are the 390px pass for this production change.
