import nodemailer from "nodemailer";

export async function sendInviteEmail(user) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_APP_PASSWORD,
    },
  });

  const info = await transporter.sendMail({
    from: `"OVPCASSS Portal" <${process.env.MAIL_USER}>`,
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
