import mongoose from "mongoose";

const scheduleEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, default: "", maxlength: 2000 },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    color: { type: String, default: "blue" },
    category: { type: String, required: true, trim: true },
    tags: { type: [String], default: [] },
    googleEventId: { type: String, default: "" },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdByName: { type: String, default: "" },
  },
  { timestamps: true },
);

export default mongoose.model("ScheduleEvent", scheduleEventSchema);
