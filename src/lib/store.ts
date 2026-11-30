import fs from "fs";
import path from "path";
import { todayISO } from "@/lib/dates";
import { buildWorld, demoSettings } from "@/lib/seed";
import type {
  Blocker,
  Commitment,
  EmailDraft,
  NotionPublish,
  Person,
  Project,
  ReminderDraft,
  SentMessage,
  Settings,
  SheetRow,
  WeeklyReport,
  World,
} from "@/lib/types";

const VERSION = 1;
const FILE = path.join(process.cwd(), ".data", "store.json");

export type Memory = World & {
  version: number;
  today: string;
  drafts: ReminderDraft[];
  sent: SentMessage[];
  emails: EmailDraft[];
  notion: NotionPublish[];
  sheets: SheetRow[];
  settings: Settings;
  report: WeeklyReport | null;
  trackerMode: "mock" | "clickup";
  trackerWarning: string | null;
};

type GlobalStore = typeof globalThis & { __northline?: Memory };

function fresh(today: string): Memory {
  return {
    version: VERSION,
    today,
    ...buildWorld(today),
    drafts: [],
    sent: [],
    emails: [],
    notion: [],
    sheets: [],
    settings: demoSettings(),
    report: null,
    trackerMode: "mock",
    trackerWarning: null,
  };
}

function readFile(today: string): Memory | null {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as Memory;
    if (parsed.version !== VERSION || parsed.today !== today) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getStore(): Memory {
  const bucket = globalThis as GlobalStore;
  const today = todayISO();
  if (!bucket.__northline || bucket.__northline.today !== today || bucket.__northline.version !== VERSION) {
    bucket.__northline = readFile(today) ?? fresh(today);
  }
  return bucket.__northline;
}

export function saveStore(): void {
  const memory = getStore();
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(memory));
  } catch {
    // A read only host keeps the in memory copy for this process.
  }
}

export function resetDemo(): Memory {
  const settings = getStore().settings;
  const bucket = globalThis as GlobalStore;
  const next = fresh(todayISO());
  next.settings = settings;
  bucket.__northline = next;
  saveStore();
  return next;
}

export function worldOf(memory: Memory): World {
  return {
    people: memory.people,
    projects: memory.projects,
    commitments: memory.commitments,
    blockers: memory.blockers,
  };
}

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function replaceWorld(next: Pick<Memory, "people" | "projects" | "commitments" | "blockers">): void {
  const memory = getStore();
  memory.people = next.people;
  memory.projects = next.projects;
  memory.commitments = next.commitments;
  memory.blockers = next.blockers;
  memory.drafts = [];
  memory.report = null;
  saveStore();
}

export function findPerson(id: string): Person | undefined {
  return getStore().people.find((person) => person.id === id);
}

export function findCommitment(id: string): Commitment | undefined {
  return getStore().commitments.find((commitment) => commitment.id === id);
}

export function findBlocker(id: string): Blocker | undefined {
  return getStore().blockers.find((blocker) => blocker.id === id);
}

export function findProject(id: string): Project | undefined {
  return getStore().projects.find((project) => project.id === id);
}
