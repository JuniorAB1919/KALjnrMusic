import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

import { trackReferenceSchema } from "./track-reference.js";

const likeSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    track: { type: trackReferenceSchema, required: true },
  },
  { timestamps: true },
);

likeSchema.index({ user: 1, "track.provider": 1, "track.providerTrackId": 1 }, { unique: true });

export const Like = (models.Like ?? model("Like", likeSchema)) as Model<InferSchemaType<typeof likeSchema>>;
