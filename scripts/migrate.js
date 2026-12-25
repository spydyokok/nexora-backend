import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pool } from "../src/config/db.js";

let client;
try {
  client = await pool.connect();
  // Serialize migration runners on the same database.
  await client.query("SELECT pg_advisory_lock(62843019)");
  await client.query(`CREATE TABLE IF NOT EXISTS public.schema_migrations (
    name TEXT PRIMARY KEY,
    checksum TEXT NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  const directory = new URL("../migrations/", import.meta.url);
  const files = (await readdir(directory)).filter((name) => name.endsWith(".sql")).sort();
  for (const name of files) {
    const sql = await readFile(new URL(name, directory), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const existing = await client.query(
      "SELECT checksum FROM public.schema_migrations WHERE name = $1", [name],
    );
    if (existing.rowCount) {
      if (existing.rows[0].checksum !== checksum) {
        throw new Error(`Applied migration changed: ${name}. Add a new migration instead.`);
      }
      continue;
    }
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(
        "INSERT INTO public.schema_migrations (name, checksum) VALUES ($1, $2)",
        [name, checksum],
      );
      await client.query("COMMIT");
      console.log(`Applied ${name}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
  console.log("Database migrations complete.");
} catch (error) {
  console.error("Migration failed:", error.code || error.message);
  process.exitCode = 1;
} finally {
  if (client) {
    await client.query("SELECT pg_advisory_unlock(62843019)").catch(() => {});
    client.release();
  }
  await pool.end();
}
