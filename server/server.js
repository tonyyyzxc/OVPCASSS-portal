import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import dotenv from "dotenv";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import driveRoutes from "./routes/route-drive.js";
import requestRoutes from "./routes/route-requests.js";
import usersRoutes from "./routes/route-users.js";
import announcementRoutes from "./routes/route-announcements.js";
import scheduleRoutes from "./routes/route-schedule.js";
import { issueCsrfToken, requireCsrf } from "./middleware/csrf.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;
const MONGODB_URL = process.env.MONGODB_URL;

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  hsts: process.env.NODE_ENV === "production"
    ? { maxAge: 31536000, includeSubDomains: true, preload: true }
    : false,
}));

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || origin === process.env.CLIENT_URL) return callback(null, true);
      callback(new Error("Origin not allowed"));
    },
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", generalLimiter);
app.use(requireCsrf);

app.get("/api/auth/csrf", authLimiter, (req, res) => {
  res.json({ csrfToken: issueCsrfToken(req, res) });
});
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
