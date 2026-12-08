import mongoose, { type InferSchemaType } from "mongoose";

export const trackReferenceSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ["audius"], required: true },
    providerTrackId: { type: String, required: true, trim: true },
    position: { type: Number, min: 0, required: true },
  },
  { _id: false },
);

export type TrackReference = InferSchemaType<typeof trackReferenceSchema>;
