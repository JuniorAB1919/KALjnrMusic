import mongoose, { type InferSchemaType, type Model } from "mongoose";

import { trackReferenceSchema } from "./track-reference.js";

const listeningHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    track: { type: trackReferenceSchema, required: true },
    listenedAt: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true },
);

listeningHistorySchema.index({ user: 1, listenedAt: -1 });

export const ListeningHistory = (mongoose.models.ListeningHistory ?? mongoose.model("ListeningHistory", listeningHistorySchema)) as Model<InferSchemaType<typeof listeningHistorySchema>>;
