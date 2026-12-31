import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { toNodeHandler } from "better-auth/node";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { auth } from "../auth";
import { getPublicAuthStatus } from "../auth-status";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { publicPlatformScript } from "./publicConfig";
import { serveStatic, setupVite } from "./vite";
import { clearProfileSession } from "../profile-session";

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  app.get("/api/auth/providers", (_req, res) => {
    res.set("Cache-Control", "no-store").json(getPublicAuthStatus());
  });
  app.delete("/api/profile-session", (_req, res) => {
    clearProfileSession(res);
    res.status(204).end();
  });

  // Better Auth must see the unconsumed request stream before body parsers.
  app.all("/api/auth/*", toNodeHandler(auth));

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    }),
  );

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => {
  const code = (error as { code?: unknown } | null)?.code;
  console.error("Server startup failed:", typeof code === "string" ? code : "UNKNOWN");
  process.exit(1);
});
