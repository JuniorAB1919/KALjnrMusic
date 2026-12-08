import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";
import { trackReferenceSchema } from "./track-reference.js";

const musicQueueSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  tracks: { type: [trackReferenceSchema], default: [] },
}, { timestamps: true });

export const MusicQueue = (models.MusicQueue ?? model("MusicQueue", musicQueueSchema)) as Model<InferSchemaType<typeof musicQueueSchema>>;
