import mongoose from "mongoose";

const ResumeProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    profile: {
      type: Object,
      required: true,
    },
    sourceHash: {
      type: String,
      required: true,
      select: false,
    },
    isLatest: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

ResumeProfileSchema.index({ userId: 1, createdAt: -1 });

const ResumeProfile = mongoose.model("ResumeProfile", ResumeProfileSchema);

export default ResumeProfile;
