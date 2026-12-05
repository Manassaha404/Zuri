import { Worker, Job } from "bullmq";
import { Resend } from "resend";
import { env } from "../env";
import { EmailJobData } from "./emailQueue";

const resend = new Resend(env.RESEND_API_KEY);

interface EmailTemplateOptions {
  title: string;
  heading: string;
  body: string;
  otp: string;
  footnote: string;
  footerLabel: string;
}

function renderEmailHtml({
  title,
  heading,
  body,
  otp,
  footnote,
  footerLabel,
}: EmailTemplateOptions): string {
  const logoUrl = `${env.CLIENT_URL}/logo.jpeg`;
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <title>${title}</title>
  <style>
    @media only screen and (max-width: 480px) {
      .email-wrap {
        padding: 20px 12px !important;
      }
      .email-card {
        padding: 24px 18px !important;
        border-radius: 10px !important;
      }
      .email-heading {
        font-size: 18px !important;
      }
      .email-otp-box {
        padding: 16px 12px !important;
      }
      .email-otp {
        font-size: 26px !important;
        letter-spacing: 4px !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f8f9fa; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8f9fa; width: 100%;">
    <tr>
      <td align="center" class="email-wrap" style="padding: 40px 16px; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #374151; -webkit-font-smoothing: antialiased;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 440px; width: 100%; margin: 0 auto;">
          <tr>
            <td class="email-card" style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 32px 28px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);">
              <div style="text-align: center; margin-bottom: 22px;">
                <img src="${logoUrl}" alt="Zuri" width="48" height="48" style="display: block; margin: 0 auto 14px; border-radius: 12px; border: 1px solid #e5e7eb; object-fit: cover;" />
                <h1 class="email-heading" style="margin: 0; color: #111111; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.3;">${heading}</h1>
              </div>

              <p style="margin: 0 0 20px; color: #374151; font-size: 14px; line-height: 1.6; text-align: center; word-break: break-word;">
                ${body}
              </p>

              <div class="email-otp-box" style="background-color: #f5f5f5; border: 1px solid #e5e7eb; border-radius: 8px; padding: 18px 16px; text-align: center; margin: 0 0 20px;">
                <span class="email-otp" style="font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 30px; font-weight: 700; letter-spacing: 6px; color: #111111; white-space: nowrap; display: inline-block;">${otp}</span>
              </div>

              <p style="margin: 0; color: #6b7280; font-size: 13px; line-height: 1.5; text-align: center; word-break: break-word;">
                ${footnote}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 16px 8px 0; text-align: center;">
              <p style="margin: 0; color: #898989; font-size: 11px; line-height: 1.4;">
                &copy; ${year} ${footerLabel}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export const emailWorker = new Worker<EmailJobData>(
  "email-queue",
  async (job: Job<EmailJobData>) => {
    const { type, email, otp } = job.data;
    try {
      if (type === "VERIFICATION") {
        await resend.emails.send({
          from: "Zuri <verify@manasx.online>",
          to: email,
          subject: "Verify your email address",
          html: renderEmailHtml({
            title: "Verify your email · Zuri",
            heading: "Verify your email",
            body: "Use the verification code below to finish setting up your Zuri account.",
            otp,
            footnote:
              'This code expires in <strong style="color: #111111;">5 minutes</strong>. If you didn&apos;t create an account, you can safely ignore this email.',
            footerLabel: "Zuri. All rights reserved.",
          }),
        });
        console.log(`Sent verification email to ${email}`);
      } else if (type === "PASSWORD_RESET") {
        await resend.emails.send({
          from: "Zuri <onboarding@manasx.online>",
          to: email,
          subject: "Reset your password",
          html: renderEmailHtml({
            title: "Reset your password · Zuri",
            heading: "Reset your password",
            body: "We received a request to reset the password for your Zuri account. Enter the code below to continue.",
            otp,
            footnote:
              'This code expires in <strong style="color: #111111;">5 minutes</strong>. If you didn&apos;t request a password reset, you can safely ignore this email.',
            footerLabel: "Zuri Security",
          }),
        });
        console.log(`Sent password reset email to ${email}`);
      }
    } catch (error) {
      console.error(`Failed to send ${type} email to ${email}:`, error);
      throw error;
    }
  },
  {
    connection: {
      host: env.REDIS_HOST || "localhost",
      port: 6379,
    },
  },
);

emailWorker.on("completed", (job) => {
  console.log(`Job ${job.id} has completed!`);
});

emailWorker.on("failed", (job, err) => {
  console.error(`Job ${job?.id} has failed with ${err.message}`);
});
