import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const port = Number(process.env.SMOKE_PORT ?? 4317);
let mongo;
let mongoUri = process.env.MONGODB_URI;

if (process.env.SMOKE_USE_MEMORY_MONGO === "true") {
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  mongo = await MongoMemoryServer.create();
  mongoUri = mongo.getUri();
}

const child = spawn(process.execPath, ["dist/server.js"], {
  env: { ...process.env, PORT: String(port), ...(mongoUri ? { MONGODB_URI: mongoUri } : {}) },
  stdio: "ignore",
});

try {
  const deadline = Date.now() + 20_000;
  let healthy = false;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Node server exited before becoming healthy (code ${child.exitCode}).`);
    }

    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      const body = await response.json();
      if (response.ok && body.status === "ok" && Object.keys(body).length === 1) {
        healthy = true;
        break;
      }
    } catch {
      // The compiled server is still starting or connecting to MongoDB.
    }

    await delay(250);
  }

  if (!healthy) throw new Error("Node server did not return { status: 'ok' } from /health.");
  console.log("Node server smoke test passed: GET /health returned { status: 'ok' }.");
} finally {
  if (child.exitCode === null) {
    child.kill("SIGTERM");
    await Promise.race([
      new Promise((resolve) => child.once("exit", resolve)),
      delay(5_000),
    ]);
    if (child.exitCode === null) child.kill("SIGKILL");
  }
  await mongo?.stop();
}
