import mongoose, { type InferSchemaType, type Model } from "mongoose";

const refreshTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  familyId: { type: String, required: true, index: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date },
  replacedByHash: { type: String },
  userAgent: { type: String, maxlength: 500 },
  ipHash: { type: String, maxlength: 64 },
}, { timestamps: true });
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshTokenSchema.index({ familyId: 1, revokedAt: 1 });
export const RefreshToken = (mongoose.models.RefreshToken ?? mongoose.model("RefreshToken", refreshTokenSchema)) as Model<InferSchemaType<typeof refreshTokenSchema>>;
