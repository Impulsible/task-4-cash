import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM = process.env.EMAIL_FROM ?? 'noreply@task4cash.com';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailInput) {
  if (!resend) {
    console.log(`[EMAIL STUB] To: ${to} | Subject: ${subject}`);
    console.log(`[EMAIL STUB] Body preview: ${html.slice(0, 120)}...`);
    return { id: 'stub-' + Date.now() };
  }
  const result = await resend.emails.send({ from: FROM, to, subject, html });
  if (result.error) {
    throw new Error(result.error.message);
  }
  return result.data;
}
