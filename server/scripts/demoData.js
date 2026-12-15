// Fills the portal with sample content for a demo, or takes it out again.
// Run from the server folder:
//   node scripts/demoData.js           add the sample content
//   node scripts/demoData.js --remove  delete only what this script added
// Sample accounts use @demo.test addresses; no emails are sent. They can sign in
// with DEMO_PASSWORD from server/.env, or not at all if it isn't set.
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/users.js";
import Announcement from "../models/Announcement.js";
import Request from "../models/request.js";
import ScheduleEvent from "../models/scheduleEvent.js";
import { hashPassword } from "../utils/passwordHash.js";

dotenv.config();
await mongoose.connect(process.env.MONGODB_URL);

const demoUsers = await User.find({ email: /@demo\.test$/ }).select("_id");
const ids = demoUsers.map((u) => u._id);
for (const Model of [Announcement, Request, ScheduleEvent])
  await Model.deleteMany({ createdBy: { $in: ids } });
await User.deleteMany({ _id: { $in: ids } });

if (process.argv.includes("--remove")) {
  console.log("Sample content removed.");
} else {
  const CAS = "Culture and the Arts, Sports Development Unit (CASDevU)";
  const ISPS = "Institutional Student Programs and Services (ISPS)";
  const SLE = "Student Leadership and Development Unit (SLeDevU)";
  const SWEU = "Student Welfare and Engagement Unit (SWEU)";

  const passwordHash = process.env.DEMO_PASSWORD
    ? await hashPassword(process.env.DEMO_PASSWORD)
    : undefined;

  const [vp, cas, isps, sle, sweu, med, dental, dorm] = await User.create(
    [
      ["vp", "Sample Admin", "OVPCASSS", "admin"],
      ["casdevu", "Sample CASDevU Staff", CAS],
      ["isps", "Sample ISPS Staff", ISPS],
      ["sledevu", "Sample SLeDevU Staff", SLE],
      ["sweu", "Sample SWEU Staff", SWEU],
      ["medical", "Sample Medical Staff", "Medical Unit"],
      ["dental", "Sample Dental Staff", "Dental Unit"],
      ["dormitory", "Sample Dormitory Staff", "Dormitory"],
    ].map(([email, name, office, role = "staff"]) => ({
      email: `${email}@demo.test`,
      name,
      office,
      role,
      status: "active",
      ...(passwordHash && { passwordHash }),
    })),
    { ordered: true },
  );
  const by = (u) => ({ createdBy: u._id, createdByName: u.name });

  const at = (days, hour, minute = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, minute, 0, 0);
    return d;
  };
  const date = (days) => {
    const d = at(days, 12);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  await Announcement.create(
    [
      [vp, "Year-end accomplishment reports", "All units, please send your **year-end accomplishment report** through the Documents page.\n\n- Use the standard template\n- Include photos of major activities\n- Have your unit head sign the last page", true, -2],
      [cas, "Auditions for the cultural dance troupe", "Auditions are open to all students. Bring comfortable clothes and your school ID. Walk-ins are welcome.", false, -1],
      [med, "Clinic hours during exam week", "The clinic will stay open until **7:00 PM** during exam week. For emergencies after hours, please contact the dormitory desk.", false, -4],
      [sle, "Leadership training: list of participants", "Student organizations may send up to three participants. Please submit names before the deadline on the schedule.", false, -6],
    ].map(([u, title, body, pinned, days]) => ({
      title,
      body,
      pinned,
      pinnedBy: pinned ? vp.name : "",
      office: u.office,
      ...by(u),
      createdAt: at(days, 9),
    })),
    { ordered: true },
  );

  await Request.create(
    [
      ["Year-end accomplishment report", "Use the standard template and include photos.", 5, [cas, isps, sle, sweu, med, dental, dorm]],
      ["Equipment inventory", "List items bought this year.", -2, [cas, med]],
      ["List of student assistants", "", 9, [isps, sweu]],
    ].flatMap(([title, note, due, offices]) =>
      offices.map((o) => ({ title, note, dueDate: date(due), office: o.office, ...by(vp) })),
    ),
    { ordered: true },
  );

  await ScheduleEvent.create(
    [
      [vp, "Unit heads meeting", 1, 9, 11, "blue", ["Meeting"], "OVPCASSS conference room. Bring your monthly updates."],
      [cas, "Dance troupe auditions", 2, 13, 16, "orange", ["Student activity"], "University gymnasium."],
      [med, "Free medical checkup", 2, 14, 17, "green", ["Student service"], "Open to all students with a valid ID."],
      [vp, "Accomplishment reports due", 5, 16, 17, "red", ["Deadline", "Document submission"], ""],
      [sle, "Leadership training", 7, 8, 17, "purple", ["Student activity"], "Whole-day session for student organizations."],
      [dorm, "Dormitory general assembly", 8, 18, 19, "yellow", ["Meeting"], ""],
      [cas, "Intramurals planning", -3, 10, 11, "orange", ["Meeting"], ""],
    ].map(([u, title, days, from, to, color, tags, description]) => ({
      title,
      description,
      startTime: at(days, from),
      endTime: at(days, to),
      color,
      tags,
      category: u.office,
      ...by(u),
    })),
    { ordered: true },
  );
  console.log("Sample content added. Remove it with: node scripts/demoData.js --remove");
}
await mongoose.disconnect();
