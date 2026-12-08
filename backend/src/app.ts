import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";

import { errorHandler } from "./middleware/error-handler.js";
import { healthRouter } from "./routes/health.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { config } from "./config/env.js";
import { createProviderSpikeRouter } from "./routes/provider-spike.routes.js";
import { createMusicRouter } from "./routes/music.routes.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        const allowed = (config.CORS_ORIGINS ?? config.FRONTEND_ORIGIN).split(",").map((item) => item.trim());
        callback(null, !origin || allowed.includes(origin));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    }),
  );
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 100,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use("/api/v1/auth", authRouter);
  if (config.PROVIDER_SPIKE_ENABLED) {
    app.use("/api/v1/dev/provider", createProviderSpikeRouter());
  }
  app.use("/api/v1/music", createMusicRouter());
  app.use("/health", healthRouter);
  app.use((_req, res) => {
    res.status(404).json({ error: { message: "Not found" } });
  });
  app.use(errorHandler);
  return app;
}
