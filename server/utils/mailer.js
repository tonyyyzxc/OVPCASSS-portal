import nodemailer from "nodemailer";

export async function sendInviteEmail(user) {
  const host = process.env.MAIL_HOST?.trim();
  const mailUser = process.env.MAIL_USER?.trim();
  const pass = process.env.MAIL_PASS?.trim() || process.env.MAIL_APP_PASSWORD?.trim();
  const from = process.env.MAIL_FROM?.trim() || (mailUser ? `"OVPCASSS Portal" <${mailUser}>` : "");

  if (!mailUser || !pass || !from)
    throw new Error("Email configuration is incomplete");

  const transporter = host
    ? nodemailer.createTransport({
        host,
        port: Number(process.env.MAIL_PORT || 587),
        secure: process.env.MAIL_SECURE === "true",
        auth: { user: mailUser, pass },
      })
    : nodemailer.createTransport({
        service: "gmail",
        auth: { user: mailUser, pass },
      });

  const info = await transporter.sendMail({
    from,
    to: user.email,
    subject: "You've been invited to the OVPCASSS Portal",
    text:
      `You've been added to the OVPCASSS Portal as ${user.role}.\n\n` +
      `Open ${process.env.CLIENT_URL} and sign in with the Google button ` +
      `using this email address (${user.email}).`,
  });

  console.log("accepted:", info.accepted, "rejected:", info.rejected);
  console.log("response:", info.response);
}
