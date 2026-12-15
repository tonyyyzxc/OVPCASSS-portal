import mongoose from "mongoose";

// An admin asking one office to upload a document.
// There is no status field: the state comes from the latest document
// uploaded for the request (see stateOf), so it can't go out of sync.
const requestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    note: { type: String, trim: true, default: "" },
    office: { type: String, required: true, trim: true },
    dueDate: { type: String, default: "" }, // "YYYY-MM-DD", or "" for no deadline
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdByName: { type: String, default: "" },
  },
  { timestamps: true },
);

// latestMeta = newest DocumentMeta uploaded for the request, or null/undefined.
export const stateOf = (latestMeta) => {
  if (!latestMeta) return "Waiting";
  return latestMeta.status === "Pending" ? "Submitted" : latestMeta.status;
};

export default mongoose.model("Request", requestSchema);
