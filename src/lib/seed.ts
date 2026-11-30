import { addDays } from "@/lib/dates";
import { DEFAULT_SETTINGS, type Blocker, type Commitment, type Person, type Project, type World } from "@/lib/types";

const PEOPLE: Person[] = [
  {
    id: "amara",
    name: "Amara Cole",
    firstName: "Amara",
    role: "Delivery lead",
    email: "amara.cole@northline.example",
    slackHandle: "@amara",
    leadId: null,
    hue: "#1f7a72",
  },
  {
    id: "lena",
    name: "Lena Okonkwo",
    firstName: "Lena",
    role: "Project manager",
    email: "lena.okonkwo@northline.example",
    slackHandle: "@lena",
    leadId: "amara",
    hue: "#3d6f9a",
  },
  {
    id: "jonah",
    name: "Jonah Reid",
    firstName: "Jonah",
    role: "Product designer",
    email: "jonah.reid@northline.example",
    slackHandle: "@jonah",
    leadId: "lena",
    hue: "#c96a2b",
  },
  {
    id: "priya",
    name: "Priya Shah",
    firstName: "Priya",
    role: "Product engineer",
    email: "priya.shah@northline.example",
    slackHandle: "@priya",
    leadId: "lena",
    hue: "#2c8c62",
  },
  {
    id: "mateo",
    name: "Mateo Alvarez",
    firstName: "Mateo",
    role: "Product engineer",
    email: "mateo.alvarez@northline.example",
    slackHandle: "@mateo",
    leadId: "amara",
    hue: "#7a4e8a",
  },
  {
    id: "elise",
    name: "Elise Moreau",
    firstName: "Elise",
    role: "Quality partner",
    email: "elise.moreau@northline.example",
    slackHandle: "@elise",
    leadId: "lena",
    hue: "#b4533a",
  },
  {
    id: "samir",
    name: "Samir Patel",
    firstName: "Samir",
    role: "Content strategist",
    email: "samir.patel@northline.example",
    slackHandle: "@samir",
    leadId: "lena",
    hue: "#b47b14",
  },
  {
    id: "theo",
    name: "Theo Lang",
    firstName: "Theo",
    role: "Product engineer",
    email: "theo.lang@northline.example",
    slackHandle: "@theo",
    leadId: "amara",
    hue: "#1a5f7a",
  },
];

const PROJECTS: Project[] = [
  {
    id: "harbor",
    name: "Harbor Bank",
    client: "Harbor Bank",
    summary: "A calmer onboarding path for new personal clients.",
  },
  {
    id: "kindred",
    name: "Kindred Health",
    client: "Kindred Health",
    summary: "A patient portal for results, visits, and questions.",
  },
  {
    id: "vesper",
    name: "Vesper Hotels",
    client: "Vesper Hotels",
    summary: "A booking refresh with clearer rates and photos.",
  },
  {
    id: "lumen",
    name: "Lumen Education",
    client: "Lumen Education",
    summary: "A course studio for short lessons and quizzes.",
  },
  {
    id: "finch",
    name: "Finch Logistics",
    client: "Finch Logistics",
    summary: "Driver tracking with quieter empty states.",
  },
  {
    id: "copper",
    name: "Copper and Co",
    client: "Copper and Co",
    summary: "A brand site for a home goods studio.",
  },
  {
    id: "oak",
    name: "Oak and Iron",
    client: "Oak and Iron",
    summary: "Menus and reservations for a restaurant group.",
  },
  {
    id: "atlas",
    name: "Atlas Retail",
    client: "Atlas Retail",
    summary: "A seasonal campaign and a tighter checkout.",
  },
];

type SeedCommitment = {
  id: string;
  title: string;
  personId: string;
  projectId: string;
  dueOffset: number;
  doneOffset?: number;
};

const COMMITMENTS: SeedCommitment[] = [
  { id: "c1", title: "Harbor Bank moodboards", personId: "jonah", projectId: "harbor", dueOffset: -12, doneOffset: -13 },
  { id: "c2", title: "Kindred Health auth spike", personId: "priya", projectId: "kindred", dueOffset: -8, doneOffset: -8 },
  { id: "c3", title: "Finch map tiles", personId: "mateo", projectId: "finch", dueOffset: -9, doneOffset: -10 },
  { id: "c4", title: "Vesper regression pass", personId: "elise", projectId: "vesper", dueOffset: -7, doneOffset: -7 },
  { id: "c5", title: "Atlas campaign lines", personId: "samir", projectId: "atlas", dueOffset: -6, doneOffset: -8 },
  { id: "c6", title: "Oak and Iron menu schema", personId: "theo", projectId: "oak", dueOffset: -4, doneOffset: -4 },
  { id: "c7", title: "Copper and Co client notes", personId: "lena", projectId: "copper", dueOffset: -3, doneOffset: -3 },
  { id: "c8", title: "Studio staffing plan", personId: "amara", projectId: "harbor", dueOffset: -10, doneOffset: -10 },
  { id: "c9", title: "Lumen quiz review", personId: "elise", projectId: "lumen", dueOffset: -5, doneOffset: -6 },
  { id: "c10", title: "Oak and Iron reservation spike", personId: "mateo", projectId: "oak", dueOffset: -2, doneOffset: -2 },
  { id: "c11", title: "Harbor help center outline", personId: "samir", projectId: "harbor", dueOffset: -14, doneOffset: -14 },
  { id: "c12", title: "Atlas promo flag", personId: "priya", projectId: "atlas", dueOffset: -1, doneOffset: -1 },
  { id: "c13", title: "Vesper photo direction", personId: "jonah", projectId: "vesper", dueOffset: -6, doneOffset: -2 },
  { id: "c14", title: "Harbor error states", personId: "priya", projectId: "harbor", dueOffset: -1 },
  { id: "c15", title: "Lumen lesson titles", personId: "samir", projectId: "lumen", dueOffset: -2 },
  { id: "c16", title: "Kindred results export", personId: "mateo", projectId: "kindred", dueOffset: -5 },
  { id: "c17", title: "Atlas checkout edge cases", personId: "theo", projectId: "atlas", dueOffset: -6 },
  { id: "c18", title: "Copper and Co staging access", personId: "elise", projectId: "copper", dueOffset: -4 },
  { id: "c19", title: "Finch empty states", personId: "jonah", projectId: "finch", dueOffset: 0 },
  { id: "c20", title: "Kindred stakeholder digest", personId: "lena", projectId: "kindred", dueOffset: 0 },
  { id: "c21", title: "Vesper rate calendar", personId: "priya", projectId: "vesper", dueOffset: 2 },
  { id: "c22", title: "Oak and Iron spring story", personId: "samir", projectId: "oak", dueOffset: 1 },
  { id: "c23", title: "Copper and Co illustration set", personId: "jonah", projectId: "copper", dueOffset: 2 },
  { id: "c24", title: "Lumen progress API", personId: "mateo", projectId: "lumen", dueOffset: 6 },
  { id: "c25", title: "Harbor statement PDF", personId: "theo", projectId: "harbor", dueOffset: 4 },
  { id: "c26", title: "Atlas smoke pass", personId: "elise", projectId: "atlas", dueOffset: 3 },
  { id: "c27", title: "Capacity review", personId: "amara", projectId: "lumen", dueOffset: 8 },
  { id: "c28", title: "Finch steering notes", personId: "lena", projectId: "finch", dueOffset: 5 },
  { id: "c29", title: "Kindred audit log", personId: "theo", projectId: "kindred", dueOffset: 9 },
  { id: "c30", title: "Finch driver notes", personId: "priya", projectId: "finch", dueOffset: 7 },
];

type SeedBlocker = {
  id: string;
  commitmentId: string;
  summary: string;
  waitingOn: string;
  severity: Blocker["severity"];
  raisedOffset: number;
  resolvedOffset?: number;
};

const BLOCKERS: SeedBlocker[] = [
  {
    id: "b1",
    commitmentId: "c18",
    summary: "Staging credentials have not arrived.",
    waitingOn: "Copper and Co client IT",
    severity: "high",
    raisedOffset: -4,
  },
  {
    id: "b2",
    commitmentId: "c23",
    summary: "The icon set is waiting on brand legal.",
    waitingOn: "Copper and Co legal",
    severity: "medium",
    raisedOffset: -1,
  },
  {
    id: "b3",
    commitmentId: "c2",
    summary: "The Kindred font license was unclear.",
    waitingOn: "Kindred brand team",
    severity: "low",
    raisedOffset: -12,
    resolvedOffset: -9,
  },
];

export function buildWorld(today: string): World {
  const people = PEOPLE.map((person) => ({ ...person }));
  const projects = PROJECTS.map((project) => ({ ...project }));
  const commitments: Commitment[] = COMMITMENTS.map((item) => {
    const dueDate = addDays(today, item.dueOffset);
    const commitment: Commitment = {
      id: item.id,
      title: item.title,
      personId: item.personId,
      projectId: item.projectId,
      dueDate,
      promisedOn: addDays(dueDate, -6),
      status: item.doneOffset === undefined ? "open" : "done",
      clickupTaskId: `cu_${item.id}`,
    };
    if (item.doneOffset !== undefined) {
      commitment.completedOn = addDays(today, item.doneOffset);
    }
    return commitment;
  });

  const blockers: Blocker[] = BLOCKERS.map((item) => {
    const commitment = commitments.find((entry) => entry.id === item.commitmentId);
    if (!commitment) throw new Error(`Missing commitment ${item.commitmentId}`);
    const blocker: Blocker = {
      id: item.id,
      commitmentId: item.commitmentId,
      personId: commitment.personId,
      projectId: commitment.projectId,
      summary: item.summary,
      waitingOn: item.waitingOn,
      severity: item.severity,
      raisedOn: addDays(today, item.raisedOffset),
    };
    if (item.resolvedOffset !== undefined) {
      blocker.resolvedOn = addDays(today, item.resolvedOffset);
    }
    return blocker;
  });

  return { people, projects, commitments, blockers };
}

export function demoSettings() {
  return { ...DEFAULT_SETTINGS };
}
