type EmailMessage = { to: string; subject: string; text: string; html?: string };
import nodemailer from 'nodemailer';

const htmlEntities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeEmailHtml = (value: string) => value.replace(/[&<>"']/g, (character) => htmlEntities[character]);

/** Send mail through the configured Gmail account using an app password. */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const user = process.env.GMAIL_USER?.trim();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
  if (!user || !appPassword) {
    throw new Error('Email is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD.');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass: appPassword }
  });
  await transporter.sendMail({ from: user, ...message });
}
