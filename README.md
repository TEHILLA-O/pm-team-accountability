# Team Accountability and Follow up

A calm workspace for a project studio. It tracks the promises people made, notices dates that have passed, drafts kind Slack reminders, and escalates unresolved blockers to a lead. Nothing is sent until a person approves it.

Built by Omnific Hand. The demo is Northline Studio, a fictional London product studio with eight live projects. Every screen works with no environment variables.

## What it does

1. **Task tracker.** A ClickUp adapter. The mock list is the default. A live pull is available once a token and list id are set.
2. **Deadline monitoring.** Each promise is kept, closed late, due today, due soon, ahead, or past date. Blockers are flagged separately, so a stuck promise still counts as past date when the date has passed.
3. **Reminder drafts.** Supportive notes for Slack. Approve mode is the default. Auto mode is a toggle, and it starts off. Auto mode only simulates a send in the mock channel. A live Slack workspace still waits for an approve click.
4. **Escalation.** After N days (default 3) a quiet flag goes to that person's lead. The same window covers an unresolved blocker, even if the date is still ahead.
5. **Weekly accountability report.** The last seven days, what was kept, where to help, open blockers, and a next focus. The wording is rule based unless Gemini, Groq, or OpenAI is configured. Counts always come from the rules, not from the model.

Views: team, one person at a time, and a blocker board.

## Workflow

```mermaid
flowchart LR
  tracker[Task tracker]
  monitor[Deadline monitoring]
  drafts[Reminder drafts]
  approve{Approve mode}
  slack[Slack]
  escalate[Escalation after N days]
  lead[Quiet flag for the lead]
  report[Weekly report]
  tracker --> monitor
  monitor --> drafts
  drafts --> approve
  approve -->|Approve click| slack
  monitor --> escalate
  escalate --> lead
  lead --> approve
  monitor --> report
```

## Screenshots

### Team

![Team view with the on time ring, open load, and a check that drafted notes without sending them](docs/screenshots/team.png)

### Reminders

![Reminder drafts waiting for approval, with approve mode selected](docs/screenshots/reminders.png)

### Blocker board

![Blockers grouped by age, including one that needs a lead](docs/screenshots/blockers.png)

### Weekly report

![Weekly accountability report](docs/screenshots/report.png)

### One person

![Elise Moreau, with her promises and the staging blocker](docs/screenshots/person.png)

### Phone

![Team view on a phone, with the bottom navigation](docs/screenshots/team-mobile.png)

## How to run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## Environment variables

All of these are optional. See `.env.example`.

| Variable | Role |
| --- | --- |
| `GEMINI_API_KEY` | Gemini narrative. Preferred when several keys are set. |
| `GROQ_API_KEY` | Groq narrative. |
| `OPENAI_API_KEY` | OpenAI narrative. |
| `AI_PROVIDER` | `gemini`, `groq`, `openai`, or `fallback`. |
| `GEMINI_MODEL` | Defaults to `gemini-2.0-flash`. |
| `GROQ_MODEL` | Defaults to `llama-3.3-70b-versatile`. |
| `OPENAI_MODEL` | Defaults to `gpt-4o-mini`. |
| `CLICKUP_API_TOKEN` | Enables Pull from ClickUp in Settings. |
| `CLICKUP_LIST_ID` | The list to pull. |
| `SLACK_BOT_TOKEN` | Live Slack. Sends happen only after approval. |
| `SLACK_CHANNEL_ID` | Channel for those sends. |
| `NOTION_API_KEY` | Publish the weekly report as a child page. |
| `NOTION_PARENT_PAGE_ID` | Parent page for that publish. |
| `GMAIL_ACCESS_TOKEN` | Save the report as a Gmail draft. |
| `GMAIL_SENDER` | From address on that draft. |
| `GOOGLE_SHEETS_ACCESS_TOKEN` | Append a metrics row. |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | Destination spreadsheet. |
| `GOOGLE_SHEETS_RANGE` | Defaults to `Sheet1!A1`. |
| `APP_BASE_URL` | Used by the n8n workflow, not by the app. |

## API

`GET /api` lists every route. The main ones:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness. |
| `GET` | `/api/team` | Team snapshot. |
| `GET` | `/api/people` and `/api/people/:id` | Per person view. |
| `GET` | `/api/commitments` | Promises with their current state. |
| `POST` | `/api/commitments/:id/kept` and `/reopen` | Mark a promise kept, or reopen it. |
| `GET` `POST` | `/api/blockers` | Board, and raise a blocker. |
| `POST` | `/api/blockers/:id/resolve` | Resolve a blocker. |
| `GET` | `/api/deadlines` | Deadline monitor output. |
| `POST` | `/api/pipeline/run` | Run the check. Creates drafts. Does not post to live Slack. |
| `GET` | `/api/reminders` | Drafts and recent mock sends. |
| `POST` | `/api/reminders/:id/approve` | The human approve click. This is the only send. |
| `POST` | `/api/reminders/:id/dismiss` | Drop a draft. |
| `POST` | `/api/reminders/approve-all` | Approve every draft that is waiting. |
| `GET` `POST` | `/api/report` | Read or refresh the weekly report. |
| `POST` | `/api/report/email` `/notion` `/sheet` | Save the report to those destinations. Mocked until tokens are set. |
| `GET` `PUT` | `/api/settings` | Escalation window, reminder lead time, auto mode. |
| `POST` | `/api/tracker/pull` and `/api/tracker/reset` | Pull ClickUp, or return to the demo. |
| `GET` `POST` | `/api/mcp` | Stateless MCP endpoint. |

MCP tools: `list_commitments`, `run_deadline_check`, `list_blockers`, `list_reminder_drafts`, `weekly_report`, `person_summary`, `approve_reminder`. `approve_reminder` requires `confirm: true`.

## n8n

Import [`n8n/workflow.json`](n8n/workflow.json). It runs at 08:00 on weekdays, and on a webhook path `accountability-check`. Both paths call `POST /api/pipeline/run`, then fetch the weekly report and the reminder drafts.

The workflow does not post to Slack. Approval stays in the app. Set `APP_BASE_URL` in n8n to the running app.

## Case study

Northline Studio keeps eight client projects moving at once: a bank onboarding path, a patient portal, a hotel booking refresh, a course studio, driver tracking, a home goods brand site, a restaurant group, and a seasonal retail campaign.

Dates used to show up in the Friday meeting, often already a few days old, and the room slid into who had missed what. The delivery lead now runs one check. The product drafts a note to the person who made the promise and asks for a new date or a blocker. If that promise is still open after three days, or a blocker has been waiting that long, a second note goes to their lead. The lead note asks for help, time, or a smaller slice. It is not a mark against the person.

Approve mode stays on, so someone reads the wording before it can reach Slack. The weekly report names what was kept and where a hand would help. In the seeded week, 12 of 18 dated promises were kept on time (67 percent), two blockers are open, and three quiet flags are ready for leads.

## Limits

See [FAILURES.md](FAILURES.md). The short version: demo state is per server process, there is no login, and live Slack never sends without an approve click.
