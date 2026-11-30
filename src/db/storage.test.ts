import { PGlite } from "@electric-sql/pglite";
import { afterAll, describe, expect, it } from "vitest";
import { insertAudit, listAudit, loadMemory, saveMemory } from "@/db/persist";
import { pgliteSql } from "@/db/pg";
import { migrate } from "@/db/sql";
import { createDemoMemory } from "@/lib/store";

const db = new PGlite();
const sql = pgliteSql(db);

afterAll(async () => {
  await db.close();
});

describe("postgres storage", () => {
  it("migrates, seeds once, and keeps data across a reload", async () => {
    await migrate(sql);
    await migrate(sql);
    const demo = createDemoMemory("2026-11-30");
    demo.sent.push({
      id: "sent1",
      draftId: demo.drafts[0]?.id ?? "draft",
      channel: "#delivery",
      body: "Hi there",
      toName: "Priya Shah",
      sentOn: "2026-11-30",
      mocked: true,
    });
    demo.sheets.push({ id: "sheet1", createdOn: "2026-11-30", values: ["week", "67"], mocked: false });
    expect(demo.drafts.length).toBeGreaterThan(0);
    expect(demo.commitments).toHaveLength(30);

    const seeded = await loadMemory(sql);
    expect(seeded).toBeNull();
    await saveMemory(sql, demo);
    const kept = await loadMemory(sql);
    expect(kept).not.toBeNull();
    if (kept) {
      kept.settings.reminderLeadDays = 4;
      await saveMemory(sql, kept);
    }

    const loaded = await loadMemory(sql);
    expect(loaded?.commitments).toHaveLength(30);
    expect(loaded?.people.map((person) => person.id).sort()).toEqual(demo.people.map((person) => person.id).sort());
    expect(loaded?.drafts).toHaveLength(demo.drafts.length);
    expect(loaded?.settings.reminderLeadDays).toBe(4);
    expect(loaded?.sent[0]?.mocked).toBe(true);
    expect(loaded?.sheets[0]?.values).toEqual(["week", "67"]);
    expect(loaded?.blockers.filter((blocker) => !blocker.resolvedOn)).toHaveLength(2);

    await insertAudit(sql, {
      id: "audit1",
      at: "2026-11-30T12:00:00.000Z",
      actor: "admin",
      role: "admin",
      action: "login",
      detail: "",
      ip: "local",
    });
    await saveMemory(sql, loaded!);
    const audit = await listAudit(sql, 5);
    expect(audit.map((row) => row.action)).toContain("login");
  }, 30_000);
});
