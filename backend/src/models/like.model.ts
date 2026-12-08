import mongoose, { type InferSchemaType, type Model } from "mongoose";

import { trackReferenceSchema } from "./track-reference.js";

const likeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    track: { type: trackReferenceSchema, required: true },
  },
  { timestamps: true },
);

likeSchema.index({ user: 1, "track.provider": 1, "track.providerTrackId": 1 }, { unique: true });

export const Like = (mongoose.models.Like ?? mongoose.model("Like", likeSchema)) as Model<InferSchemaType<typeof likeSchema>>;
