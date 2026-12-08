import mongoose, { type InferSchemaType, type Model } from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true, trim: true, maxlength: 120 },
    targetType: { type: String, required: true, trim: true, maxlength: 80 },
    targetId: { type: String, trim: true, maxlength: 200 },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

export const AuditLog = (mongoose.models.AuditLog ?? mongoose.model("AuditLog", auditLogSchema)) as Model<InferSchemaType<typeof auditLogSchema>>;
