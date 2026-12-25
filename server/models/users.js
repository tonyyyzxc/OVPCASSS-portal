import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    googleId: {
      type: String,
      default: null,
    },
    passwordHash: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: ["admin", "staff"],
      default: "staff",
    },
    status: {
      type: String,
      enum: ["invited", "active"],
      default: "invited",
    },
    name: { type: String, trim: true, default: "" },
    office: { type: String, trim: true, default: "" },
    picture: { type: String, default: "" }, // photo the user uploaded
    googlePicture: { type: String, default: "" }, // synced from Google login
    tokenVersion: { type: Number, default: 0 },
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, default: null, select: false },
    lastFailedLoginAt: { type: Date, default: null, select: false },
    driveRefreshToken: { type: String, select: false },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

export default User;
