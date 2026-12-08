import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

import { trackReferenceSchema } from "./track-reference.js";

const playlistSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500 },
    isPublic: { type: Boolean, default: false, required: true },
    tracks: { type: [trackReferenceSchema], default: [] },
  },
  { timestamps: true },
);

playlistSchema.index({ owner: 1, updatedAt: -1 });

export const Playlist = (models.Playlist ?? model("Playlist", playlistSchema)) as Model<InferSchemaType<typeof playlistSchema>>;
