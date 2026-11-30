# Known limits

These are the limits of this demo, not a list of past outages.

- Demo state lives in the server process, with a best effort copy in `.data/store.json` when the disk is writable. On Vercel each instance starts from the seed, so an approval on one instance is not shared with another, and a cold start restores the sample studio.
- There is no login. Do not put live tokens on a public URL. Anyone who can reach the API can run the check or approve a draft.
- ClickUp is mock until you pull. A live pull maps the first assignee by email onto the studio people, and unknown assignees land on an Unassigned row. Custom fields, comments, and subtask trees are not read. A pull replaces the demo promises.
- Slack auto mode never posts to a live workspace. The shared brief for these products says a person approves every outgoing message. Auto mode only marks new drafts as sent when Slack is still mocked. Turning it on is a demo control, and it defaults to off.
- Gmail and Google Sheets real modes need a bearer access token you already hold. This app does not run OAuth or refresh a token. Tokens expire, and a failure leaves the local demo record unsaved.
- Notion publish creates a child page of plain paragraphs. It does not create a database, and the parent page id must already allow the integration.
- Narrative copy uses Gemini, Groq, or OpenAI when a key is set, in that order unless `AI_PROVIDER` picks one. If the call fails, the JSON is the wrong shape, or the wording is punitive, the rule based narrative is kept. Numbers in the report are computed here, not taken from the model. Dashes in model text are rewritten as spaces, which can make a compound word look clumsy.
- Dates are calendar dates in UTC. A promise due "today" for someone far from UTC can look a day off.
- The n8n workflow calls this app over HTTP. It does not send Slack messages. Set `APP_BASE_URL` in n8n to the running app.
- There is no archive. Restarting without the `.data` file, or crossing midnight in a fresh process, rebuilds the seed around the new day.
- The product is English only. Reminder text does not read ClickUp comments.
- Escalation follows the lead link in the seed. The delivery lead has nobody above them, so a flag on their own promise stays with them.
- Tests cover the deadline, reminder, escalation, report, and copy rules. They do not cover pixel layout.
- Screenshots in the README are the seeded Northline Studio demo.
