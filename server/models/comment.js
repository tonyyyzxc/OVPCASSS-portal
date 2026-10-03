import mongoose from "mongoose";

// Review comments on a shared document, keyed by its Drive file id.
const commentSchema = new mongoose.Schema(
  {
    driveFileId: { type: String, required: true, index: true },
    authorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorName: { type: String, default: "" },
    authorEmail: { type: String, default: "" },
    authorOffice: { type: String, default: "" },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

export default mongoose.model("Comment", commentSchema);
