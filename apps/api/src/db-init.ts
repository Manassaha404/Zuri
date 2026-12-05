import path from "path";
import { db } from "@repo/database";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { setupDBForAgent } from "@repo/services/agent/pg-for-agent";

/**
 * Runs Drizzle SQL migrations and initializes LangGraph Postgres tables.
 * Executed in production Docker prior to starting API/MCP containers.
 */
async function main() {
  const migrationsFolder = path.resolve(
    process.cwd(),
    "packages/database/drizzle",
  );

  console.log(`Running Drizzle migrations from ${migrationsFolder}...`);
  await migrate(db, { migrationsFolder });
  console.log("Drizzle migrations complete.");

  console.log("Running Agent DB setup...");
  await setupDBForAgent();
  console.log("Agent DB setup complete.");

  process.exit(0);
}

main().catch((err) => {
  console.error("DB initialization failed:", err);
  process.exit(1);
});
