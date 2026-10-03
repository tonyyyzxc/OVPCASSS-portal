import mongoose from "mongoose";

// Drive knows name/date/owner. This stores what Drive doesn't: office + status.
const documentMetaSchema = new mongoose.Schema(
  {
    driveFileId: { type: String, required: true, unique: true, index: true },
    scope: { type: String, enum: ["shared", "mine"], required: true },
    ownerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    uploaderEmail: { type: String, default: "" },
    office: { type: String, default: "Unassigned" },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    // Who made the last approve/reject decision
    reviewedByName: { type: String, default: "" },
    reviewedByEmail: { type: String, default: "" },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.model("DocumentMeta", documentMetaSchema);
