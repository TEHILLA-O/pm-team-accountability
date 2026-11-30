export type Sql = {
  query<T extends Record<string, unknown> = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  exec(text: string): Promise<void>;
  transaction<T>(fn: (sql: Sql) => Promise<T>): Promise<T>;
};

export const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  id text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS people (
  id text PRIMARY KEY,
  name text NOT NULL,
  first_name text NOT NULL,
  role text NOT NULL,
  email text NOT NULL,
  slack_handle text NOT NULL,
  lead_id text,
  hue text NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id text PRIMARY KEY,
  name text NOT NULL,
  client text NOT NULL,
  summary text NOT NULL
);
CREATE TABLE IF NOT EXISTS commitments (
  id text PRIMARY KEY,
  title text NOT NULL,
  person_id text NOT NULL,
  project_id text NOT NULL,
  due_date text NOT NULL,
  promised_on text NOT NULL,
  status text NOT NULL,
  completed_on text,
  clickup_task_id text NOT NULL
);
CREATE TABLE IF NOT EXISTS blockers (
  id text PRIMARY KEY,
  commitment_id text NOT NULL,
  person_id text NOT NULL,
  project_id text NOT NULL,
  summary text NOT NULL,
  waiting_on text NOT NULL,
  severity text NOT NULL,
  raised_on text NOT NULL,
  resolved_on text
);
CREATE TABLE IF NOT EXISTS reminder_drafts (
  id text PRIMARY KEY,
  kind text NOT NULL,
  commitment_id text NOT NULL,
  person_id text NOT NULL,
  to_person_id text NOT NULL,
  project_id text NOT NULL,
  channel text NOT NULL,
  body text NOT NULL,
  reason text NOT NULL,
  status text NOT NULL,
  created_on text NOT NULL,
  sent_on text
);
CREATE TABLE IF NOT EXISTS sent_messages (
  id text PRIMARY KEY,
  draft_id text NOT NULL,
  channel text NOT NULL,
  body text NOT NULL,
  to_name text NOT NULL,
  sent_on text NOT NULL,
  mocked boolean NOT NULL
);
CREATE TABLE IF NOT EXISTS email_drafts (
  id text PRIMARY KEY,
  to_address text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  created_on text NOT NULL,
  mocked boolean NOT NULL
);
CREATE TABLE IF NOT EXISTS notion_publishes (
  id text PRIMARY KEY,
  title text NOT NULL,
  url text NOT NULL,
  created_on text NOT NULL,
  mocked boolean NOT NULL
);
CREATE TABLE IF NOT EXISTS sheet_rows (
  id text PRIMARY KEY,
  created_on text NOT NULL,
  values_json text NOT NULL,
  mocked boolean NOT NULL
);
CREATE TABLE IF NOT EXISTS app_state (
  id integer PRIMARY KEY,
  version integer NOT NULL,
  today text NOT NULL,
  settings_json text NOT NULL,
  report_json text,
  tracker_mode text NOT NULL,
  tracker_warning text
);
CREATE TABLE IF NOT EXISTS audit_log (
  id text PRIMARY KEY,
  at text NOT NULL,
  actor text NOT NULL,
  role text NOT NULL,
  action text NOT NULL,
  detail text NOT NULL,
  ip text NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_log_at ON audit_log (at DESC);
`;

export async function migrate(sql: Sql): Promise<void> {
  const statements = MIGRATION_SQL.split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
  for (const statement of statements) await sql.exec(statement);
  await sql.query("INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT DO NOTHING", ["001"]);
}
