import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import driveRoutes from "./routes/route-drive.js";
import requestRoutes from "./routes/route-requests.js";
import usersRoutes from "./routes/route-users.js";
import announcementRoutes from "./routes/route-announcements.js";
import scheduleRoutes from "./routes/route-schedule.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;
const MONGODB_URL = process.env.MONGODB_URL;

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json());
app.use("/api/drive", driveRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/schedule", scheduleRoutes);

app.get("/", (req, res) => {
  res.send("Server online!");
});

app.use("/api/auth", authRoutes);

mongoose.connect(MONGODB_URL).then(() => {
  console.log("MONGODB ONLINE!");
});

app.listen(port, () => {
  console.log(`Server is running at localhost:${port}`);
});
