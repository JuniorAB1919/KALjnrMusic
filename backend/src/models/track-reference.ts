import { Schema, type InferSchemaType } from "mongoose";

export const trackReferenceSchema = new Schema(
  {
    provider: { type: String, enum: ["audius", "jamendo"], required: true },
    providerTrackId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    artist: { type: String, required: true, trim: true },
    album: { type: String, trim: true },
    artworkReference: { type: String, trim: true },
    durationSeconds: { type: Number, min: 0 },
    availability: {
      type: String,
      enum: ["unknown", "available", "restricted", "unavailable", "territory_blocked", "age_restricted"],
      default: "unknown",
      required: true,
    },
    licenseType: { type: String, trim: true },
    attributionText: { type: String, trim: true },
    attributionUrl: { type: String, trim: true },
    territoryCodes: [{ type: String, uppercase: true, trim: true }],
    ageRestriction: { type: Number, min: 0 },
  },
  { _id: false },
);

export type TrackReference = InferSchemaType<typeof trackReferenceSchema>;
