import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["user", "playlist", "track"], required: true },
    targetId: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true, maxlength: 100 },
    details: { type: String, trim: true, maxlength: 2000 },
    status: { type: String, enum: ["open", "reviewing", "resolved", "dismissed"], default: "open", required: true },
  },
  { timestamps: true },
);

reportSchema.index({ status: 1, createdAt: 1 });

export const Report = mongoose.models.Report ?? mongoose.model("Report", reportSchema);
