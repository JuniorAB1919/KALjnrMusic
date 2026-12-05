import { createApp } from "./app.js";
import { config } from "./config/env.js";
import { closeDatabase, connectDatabase } from "./db.js";

const app = createApp();
await connectDatabase();
const server = app.listen(config.PORT, () => console.info(`KALjnr MUSIC API listening on port ${config.PORT}`));
let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close(async () => { await closeDatabase(); process.exit(0); });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
