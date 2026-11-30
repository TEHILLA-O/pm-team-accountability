import { migrate } from "@/db/sql";
import { loadMemory, saveMemory } from "@/db/persist";
import { pgSql } from "@/db/pg";
import { createDemoMemory } from "@/lib/store";

async function main() {
  const command = process.argv[2];
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }
  const sql = pgSql();
  if (command === "migrate") {
    await migrate(sql);
    console.log("Migrations are up to date.");
    return;
  }
  if (command === "seed") {
    await migrate(sql);
    const existing = await loadMemory(sql);
    if (existing) {
      console.log("The database already has data. Nothing was replaced.");
      return;
    }
    await saveMemory(sql, createDemoMemory());
    console.log("Seeded the studio.");
    return;
  }
  console.error("Use migrate or seed.");
  process.exit(1);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Database command failed.";
  console.error(message);
  process.exit(1);
});
