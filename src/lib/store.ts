import fs from "fs";
import path from "path";
import { loadMemory, saveMemory } from "@/db/persist";
import { pgSql } from "@/db/pg";
import { migrate } from "@/db/sql";
import { todayISO } from "@/lib/dates";
import { demoDrafts } from "@/lib/demo-drafts";
import { log } from "@/lib/log";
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

type GlobalStore = typeof globalThis & { __northline?: Memory; __northlineLoad?: Promise<Memory> };

export function createDemoMemory(today = todayISO()): Memory {
  const world = buildWorld(today);
  const settings = demoSettings();
  return {
    version: VERSION,
    today,
    ...world,
    drafts: demoDrafts(world, today, settings),
    sent: [],
    emails: [],
    notion: [],
    sheets: [],
    settings,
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

function writeFile(memory: Memory) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(memory));
  } catch {
    // A read only host keeps the in memory copy for this process.
  }
}

async function loadProduction(): Promise<Memory> {
  const sql = pgSql();
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await migrate(sql);
      const loaded = await loadMemory(sql);
      if (!loaded) {
        const seeded = createDemoMemory();
        await saveMemory(sql, seeded);
        return seeded;
      }
      loaded.today = todayISO();
      return loaded;
    } catch (error) {
      last = error;
      log("warn", "database", { attempt, message: error instanceof Error ? error.message : "unavailable" });
      await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
    }
  }
  throw last instanceof Error ? last : new Error("The database did not answer.");
}

export async function getStore(): Promise<Memory> {
  const bucket = globalThis as GlobalStore;
  const today = todayISO();
  if (process.env.DATABASE_URL) {
    if (bucket.__northline) {
      bucket.__northline.today = today;
      return bucket.__northline;
    }
    if (!bucket.__northlineLoad) {
      bucket.__northlineLoad = loadProduction().finally(() => {
        bucket.__northlineLoad = undefined;
      });
    }
    bucket.__northline = await bucket.__northlineLoad;
    return bucket.__northline;
  }
  if (!bucket.__northline || bucket.__northline.today !== today || bucket.__northline.version !== VERSION) {
    bucket.__northline = readFile(today) ?? createDemoMemory(today);
  }
  return bucket.__northline;
}

function loaded(): Memory {
  const memory = (globalThis as GlobalStore).__northline;
  if (!memory) throw new Error("Store is not loaded.");
  return memory;
}

export async function saveStore(): Promise<void> {
  const memory = loaded();
  if (process.env.DATABASE_URL) {
    await saveMemory(pgSql(), memory);
    return;
  }
  writeFile(memory);
}

export async function resetDemo(): Promise<Memory> {
  const settings = (await getStore()).settings;
  const next = createDemoMemory();
  next.settings = settings;
  (globalThis as GlobalStore).__northline = next;
  await saveStore();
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

export async function replaceWorld(next: Pick<Memory, "people" | "projects" | "commitments" | "blockers">): Promise<void> {
  const memory = await getStore();
  memory.people = next.people;
  memory.projects = next.projects;
  memory.commitments = next.commitments;
  memory.blockers = next.blockers;
  memory.drafts = [];
  memory.report = null;
  await saveStore();
}

export function findPerson(id: string): Person | undefined {
  return loaded().people.find((person) => person.id === id);
}

export function findCommitment(id: string): Commitment | undefined {
  return loaded().commitments.find((commitment) => commitment.id === id);
}

export function findBlocker(id: string): Blocker | undefined {
  return loaded().blockers.find((blocker) => blocker.id === id);
}

export function findProject(id: string): Project | undefined {
  return loaded().projects.find((project) => project.id === id);
}

export function usingDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}
