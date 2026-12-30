import nodemailer from "nodemailer"; // sends emails

export async function sendMail(to, subject, text) {
  try {
    const transporter = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } }); // log in to Gmail
    await transporter.sendMail({ from: `"AuditTrail" <${process.env.MAIL_USER}>`, to, subject, text }); // send
    return true; // worked
  } catch (error) {
    console.error("Email failed:", error.message); // never break the app
    return false; // did not work
  }
}