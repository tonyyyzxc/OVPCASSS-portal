import mongoose from "mongoose";

// A post any logged-in user can make, with up to a few files attached.
// The files' bytes are stored in MongoDB (GridFS, bucket "announcementFiles");
// fileId points at the stored file.
const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    office: { type: String, trim: true, default: "" }, // poster's office at the time
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdByName: { type: String, default: "" },
    edited: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
    pinnedBy: { type: String, default: "" }, // name of the admin who pinned it
    files: [
      {
        _id: false,
        fileId: { type: mongoose.Schema.Types.ObjectId, required: true },
        name: { type: String, required: true }, // original name shown to people
        mimeType: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.model("Announcement", announcementSchema);
