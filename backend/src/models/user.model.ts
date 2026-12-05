import { model, models, Schema } from "mongoose";

const userSchema = new Schema(
  {
    username: { type: String, required: true, trim: true, minlength: 3, maxlength: 20 },
    email: { type: String, required: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["listener", "moderator", "admin"], default: "listener", required: true },
    ageConfirmedAt: { type: Date },
    listeningActivityPrivate: { type: Boolean, default: true, required: true },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });

export const User = models.User ?? model("User", userSchema);
