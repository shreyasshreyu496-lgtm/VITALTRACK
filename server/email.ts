import nodemailer, { type Transporter } from "nodemailer";
import { resolveAuthRuntimeConfig } from "./auth-runtime";

type AuthEmailKind = "verification" | "password-reset";

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  const runtime = resolveAuthRuntimeConfig();
  if (!runtime.emailDeliveryConfigured) {
    throw new Error("Auth email delivery is not configured.");
  }
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("SMTP_PORT must be a valid TCP port.");
    }
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE === "true" || port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }
  return transporter;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => {
    const replacements: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return replacements[character] ?? character;
  });
}

export async function sendAuthEmail(
  to: string,
  url: string,
  kind: AuthEmailKind,
): Promise<void> {
  const subject = kind === "verification" ? "Verify your VitalTrack email" : "Reset your VitalTrack password";
  const action = kind === "verification" ? "verify your email address" : "choose a new password";
  const safeURL = escapeHtml(url);
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject,
    text: `Use this secure link to ${action}:\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Use this secure link to ${action}:</p><p><a href="${safeURL}">${safeURL}</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}
