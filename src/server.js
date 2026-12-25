import "dotenv/config";
import connectDB, { pool } from "./config/db.js";
import { createApp } from "./app.js";

try {
  await connectDB();
  const app = createApp();
  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be between 1 and 65535.");
  }
  const server = app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
  server.on("error", async (error) => {
    console.error("Server failed:", error.code || error.name);
    await app.locals.sessionStore.close();
    await pool.end();
    process.exitCode = 1;
  });
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    server.close(async () => {
      await app.locals.sessionStore.close();
      await pool.end();
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} catch (error) {
  console.error("Startup failed:", error.code || error.message);
  console.error("Check DATABASE_URL and run npm run db:migrate before starting.");
  await pool.end();
  process.exitCode = 1;
}
