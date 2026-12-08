import mongoose, { type InferSchemaType, type Model } from "mongoose";
import { trackReferenceSchema } from "./track-reference.js";

const musicQueueSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  tracks: { type: [trackReferenceSchema], default: [] },
}, { timestamps: true });

export const MusicQueue = (mongoose.models.MusicQueue ?? mongoose.model("MusicQueue", musicQueueSchema)) as Model<InferSchemaType<typeof musicQueueSchema>>;
