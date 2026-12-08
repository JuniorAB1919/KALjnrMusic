import dns from "node:dns";
import mongoose from "mongoose";
import { config } from "./config/env.js";

export async function connectDatabase() {
  if (config.MONGODB_DNS_SERVERS) dns.setServers(config.MONGODB_DNS_SERVERS);
  await mongoose.connect(config.MONGODB_URI);
}

export async function closeDatabase() {
  await mongoose.disconnect();
}
