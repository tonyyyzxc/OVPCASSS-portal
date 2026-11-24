import mongoose from "mongoose";

const googleCalendarConnectionSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "primary" },
    connectedEmail: { type: String, required: true, trim: true },
    refreshToken: { type: String, required: true, select: false },
    connectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    connectedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export default mongoose.model(
  "GoogleCalendarConnection",
  googleCalendarConnectionSchema,
);
