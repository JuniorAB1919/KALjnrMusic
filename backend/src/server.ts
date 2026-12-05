import { createApp } from "./app.js";
import { config } from "./config/env.js";

const app = createApp();

app.listen(config.PORT, () => {
  console.info(`KALjnr MUSIC API listening on port ${config.PORT}`);
});
