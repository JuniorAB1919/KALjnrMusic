import mongoose from "mongoose";
import { config } from "./config/env.js";

export async function connectDatabase() {
  await mongoose.connect(config.MONGODB_URI);
}

export async function closeDatabase() {
  await mongoose.disconnect();
}
