type EmailMessage = { to: string; subject: string; text: string; html?: string };

const htmlEntities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeEmailHtml = (value: string) => value.replace(/[&<>"']/g, (character) => htmlEntities[character]);

/** Email uses HTTPS API delivery so it works on hosts that block SMTP egress. */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error('Email is not configured. Set EMAIL_FROM and an email provider credential.');

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('Email is not configured. Set RESEND_API_KEY.');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, ...message })
  });
  if (!response.ok) throw new Error(`Email provider rejected message (${response.status})`);
}
