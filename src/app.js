import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";

export function createApp() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  }
  const app = express();
  app.disable("x-powered-by");
  // Set only to the number of trusted reverse-proxy hops in your deployment.
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
  if (!Number.isInteger(proxyHops) || proxyHops < 0) {
    throw new Error("TRUST_PROXY_HOPS must be a non-negative integer.");
  }
  if (proxyHops) app.set("trust proxy", proxyHops);
  app.use(express.json({ limit: "16kb" }));

  const PgSession = connectPgSimple(session);
  const sessionStore = new PgSession({
    pool, schemaName: "public", tableName: "sessions",
    createTableIfMissing: false,
    errorLog: (error) => console.error("Session store error:", error.code || error.name),
  });
  app.locals.sessionStore = sessionStore;
  app.use(session({
    name: "nexora.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 8 * 60 * 60 * 1000,
      path: "/",
    },
  }));

  app.use("/api/auth", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  }, authRoutes);
  app.get("/api/health", (req, res) => {
    res.json({ message: "Nexora backend is running" });
  });
  app.use((req, res) => res.status(404).json({ message: "API route not found." }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.type === "entity.parse.failed" ? 400
      : error.type === "entity.too.large" ? 413 : 500;
    console.error("Request failed:", error.code || error.name);
    res.status(status).json({ message: status === 400 ? "Invalid JSON body."
      : status === 413 ? "Request body is too large." : "Something went wrong. Please try again." });
  });
  return app;
}
