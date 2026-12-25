import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL missing in backend/.env.");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

// Do not print the connection URL, password or SQL parameter values.
pool.on("error", (error) => {
  console.error("PostgreSQL pool error:", error.code || error.name);
});

export default async function connectDB() {
  await pool.query("SELECT 1");
  // Fail at startup, rather than during registration, if migrations are missing.
  await pool.query("SELECT id FROM public.users LIMIT 0");
  await pool.query("SELECT sid FROM public.sessions LIMIT 0");
  console.log("PostgreSQL connected successfully");
}
