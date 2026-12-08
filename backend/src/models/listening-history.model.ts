import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

import { trackReferenceSchema } from "./track-reference.js";

const listeningHistorySchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    track: { type: trackReferenceSchema, required: true },
    listenedAt: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true },
);

listeningHistorySchema.index({ user: 1, listenedAt: -1 });

export const ListeningHistory = (models.ListeningHistory ?? model("ListeningHistory", listeningHistorySchema)) as Model<InferSchemaType<typeof listeningHistorySchema>>;
