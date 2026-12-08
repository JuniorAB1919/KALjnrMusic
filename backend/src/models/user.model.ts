import mongoose, { type InferSchemaType, type Model } from "mongoose";

const reservedUsernames = new Set(["admin", "administrator", "api", "help", "login", "logout", "root", "support", "system", "www"]);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, lowercase: true, minlength: 3, maxlength: 20, match: /^[a-z0-9_]+$/, validate: { validator: (value: string) => !reservedUsernames.has(value), message: "Username is reserved" } },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    emailVerifiedAt: { type: Date },
    ageConfirmedAt: { type: Date },
    termsAcceptedAt: { type: Date },
    termsVersion: { type: String },
    listeningActivityPrivate: { type: Boolean, default: true, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user", required: true },
    status: { type: String, enum: ["active", "suspended", "banned"], default: "active", required: true },
    failedLoginCount: { type: Number, default: 0, required: true },
    lockedUntil: { type: Date },
    verificationTokenHash: { type: String, select: false },
    verificationTokenExpiresAt: { type: Date, select: false },
    lastVerificationSentAt: { type: Date },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
    lastResetSentAt: { type: Date },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
userSchema.index({ verificationTokenHash: 1 }, { sparse: true });
userSchema.index({ resetTokenHash: 1 }, { sparse: true });

export const User = (mongoose.models.User ?? mongoose.model("User", userSchema)) as Model<InferSchemaType<typeof userSchema>>;
