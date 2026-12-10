
import { Resend } from "resend";

export const EMAIL_FROM =
  process.env.EMAIL_FROM ||
  "Aman Digital Solutions <onboarding@resend.dev>";

export const ADMIN_EMAIL =
  process.env.ADMIN_EMAIL ||
  "hello@amandigitalsolutions.com";

type SendEmailPayload = Parameters<
  Resend["emails"]["send"]
>[0];

type SendEmailOptions = Parameters<
  Resend["emails"]["send"]
>[1];

export async function sendEmail(
  payload: SendEmailPayload,
  options?: SendEmailOptions,
) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error("RESEND_API_KEY is not configured.");

    return {
      data: null,
      error: new Error(
        "Email service is not configured.",
      ),
    };
  }

  const resend = new Resend(apiKey);

  return resend.emails.send(payload, options);
}
