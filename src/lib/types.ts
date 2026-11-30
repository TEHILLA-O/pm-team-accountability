export type CommitmentStatus = "open" | "done";

export type Person = {
  id: string;
  name: string;
  firstName: string;
  role: string;
  email: string;
  slackHandle: string;
  leadId: string | null;
  hue: string;
};

export type Project = {
  id: string;
  name: string;
  client: string;
  summary: string;
};

export type Commitment = {
  id: string;
  title: string;
  personId: string;
  projectId: string;
  dueDate: string;
  promisedOn: string;
  status: CommitmentStatus;
  completedOn?: string;
  clickupTaskId: string;
};

export type BlockerSeverity = "low" | "medium" | "high";

export type Blocker = {
  id: string;
  commitmentId: string;
  personId: string;
  projectId: string;
  summary: string;
  waitingOn: string;
  severity: BlockerSeverity;
  raisedOn: string;
  resolvedOn?: string;
};

export type DraftKind = "nudge" | "escalation";

export type DraftStatus = "draft" | "sent" | "dismissed";

export type ReminderDraft = {
  id: string;
  kind: DraftKind;
  commitmentId: string;
  personId: string;
  toPersonId: string;
  projectId: string;
  channel: string;
  body: string;
  reason: string;
  status: DraftStatus;
  createdOn: string;
  sentOn?: string;
};

export type Settings = {
  escalationAfterDays: number;
  reminderLeadDays: number;
  reminderAutoSend: boolean;
};

export type SentMessage = {
  id: string;
  draftId: string;
  channel: string;
  body: string;
  toName: string;
  sentOn: string;
  mocked: boolean;
};

export type EmailDraft = {
  id: string;
  to: string;
  subject: string;
  body: string;
  createdOn: string;
  mocked: boolean;
};

export type NotionPublish = {
  id: string;
  title: string;
  url: string;
  createdOn: string;
  mocked: boolean;
};

export type SheetRow = {
  id: string;
  createdOn: string;
  values: string[];
  mocked: boolean;
};

export type AiProviderName = "fallback" | "gemini" | "groq" | "openai";

export type WeeklyReport = {
  asOf: string;
  weekStart: string;
  weekEnd: string;
  headline: string;
  onTimeRate: number;
  kept: number;
  keptLate: number;
  pastDate: number;
  openBlockers: number;
  provider: AiProviderName;
  celebrations: string[];
  people: Array<{
    personId: string;
    name: string;
    kept: number;
    keptLate: number;
    pastDate: number;
    blocked: number;
    note: string;
  }>;
  needsSupport: Array<{
    commitmentId: string;
    personName: string;
    commitment: string;
    daysPast: number;
    suggestion: string;
  }>;
  blockers: Array<{
    summary: string;
    waitingOn: string;
    daysOpen: number;
    personName: string;
    projectName: string;
  }>;
  nextWeekFocus: string[];
};

export type DeadlineState =
  | "kept"
  | "kept_late"
  | "overdue"
  | "due_today"
  | "due_soon"
  | "upcoming";

export type CommitmentSnapshot = {
  id: string;
  state: DeadlineState;
  blocked: boolean;
  daysUntilDue: number;
  daysPast: number;
  blockerAge?: number;
  blockerId?: string;
};

export type World = {
  people: Person[];
  projects: Project[];
  commitments: Commitment[];
  blockers: Blocker[];
};

export const DEFAULT_SETTINGS: Settings = {
  escalationAfterDays: 3,
  reminderLeadDays: 2,
  reminderAutoSend: false,
};

export const MOCK_CHANNEL = "#delivery";
