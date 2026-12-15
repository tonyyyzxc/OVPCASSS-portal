// Creates the first admin account, since accounts are otherwise invite-only.
// Reads LOCAL_ADMIN_EMAIL and LOCAL_ADMIN_PASSWORD from server/.env.
// Run from the server folder: node scripts/createAdmin.js
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/users.js";
import { hashPassword } from "../utils/passwordHash.js";

dotenv.config();

const email = process.env.LOCAL_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.LOCAL_ADMIN_PASSWORD;
if (!email || !password) {
  console.error("Set LOCAL_ADMIN_EMAIL and LOCAL_ADMIN_PASSWORD in server/.env");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URL);
if (await User.exists({ email })) {
  console.log(`${email} already exists; nothing changed.`);
} else {
  await User.create({
    email,
    name: "Local Admin",
    office: "OVPCASSS",
    role: "admin",
    status: "active",
    passwordHash: await hashPassword(password),
  });
  console.log(`Created admin ${email}`);
}
await mongoose.disconnect();
