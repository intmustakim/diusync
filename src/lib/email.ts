import nodemailer from "nodemailer";
import crypto from "crypto";
import path from "path";
import fs from "fs";

export interface SendOtpOptions {
  to: string;
  otp: string;
  userName?: string;
  action?: string;
  actionUrl?: string;
}

export interface SendPasswordResetOptions {
  to: string;
  resetLink: string;
  userName?: string;
  appName?: string;
}

/**
 * Generates a 6-character alphanumeric verification code (letters + numbers, uppercase).
 * Excludes ambiguous characters (0, O, 1, I) to eliminate mistypes.
 */
export function generateAlphanumericOtp(length = 6): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let result = "";
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}

export function getEmailTransport() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const secure = process.env.SMTP_SECURE !== "false";
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "");

  if (!user || !pass) {
    return null;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });

  return { transporter, user };
}

export interface SendCampaignEmailOptions {
  to: string;
  subject: string;
  senderName?: string;
  html: string;
}

/**
 * Sends a bulk marketing/campaign announcement email with custom sender name and HTML template.
 */
export async function sendCampaignEmail({
  to,
  subject,
  senderName = "DIU Sync Announcement",
  html,
}: SendCampaignEmailOptions): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  const transportConfig = getEmailTransport();
  if (!transportConfig) {
    return {
      success: false,
      error: "SMTP is not configured in .env.local",
    };
  }

  const { transporter, user } = transportConfig;
  const from = `${senderName} <${process.env.SMTP_FROM_EMAIL || user}>`;

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });
    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error: any) {
    console.error(`[CAMPAIGN EMAIL ERROR to ${to}]:`, error);
    return {
      success: false,
      error: error.message || "Failed to deliver email",
    };
  }
}

/**
 * Public hosted HTTPS URL for the email logo.
 * Must use the canonical 'www.diusync.com' domain with a live 200 OK asset
 * to prevent 308 redirects and 404 broken image placeholders in Gmail proxy.
 */
const EMAIL_LOGO_URL = "https://www.diusync.com/icon-192x192.png";

/**
 * Clean SVG + 200 OK Image hybrid logo cell for email headers.
 * - Embeds the SVG vector definition for modern clients.
 * - Provides the verified 200 OK HTTPS image for Gmail / Outlook (no broken icons).
 * - Leaves transporter.sendMail attachments empty so Gmail shows NO file attachment chip.
 */
function renderEmailLogoCell(): string {
  return `<td class="logo" width="40" height="40" align="center" valign="middle" bgcolor="#0e0e0c" style="width:40px;height:40px;background:#0e0e0c;border-radius:11px;overflow:hidden;line-height:0;padding:0;text-align:center;">
    <!--[if !mso]><!-->
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">
      <svg width="28" height="28" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 5 L36 13 L20 21 L4 13 Z" fill="#38bdf8"/>
        <path d="M10 16.5 L10 24 C10 28.5 15 31 20 31 C25 31 30 28.5 30 24 L30 16.5 L20 21.5 Z" fill="#0284c7"/>
        <path d="M20 9 C26 9 31 13.5 31 19.5 C31 25.5 25.5 29.5 20 29.5 C16 29.5 13 27 11.5 24 C12 23 13 22 14.5 22 C15.5 24 17.5 25.5 20 25.5 C23.5 25.5 27 23 27 19.5 C27 16 23.5 13.5 20 13.5 C17 13.5 15 15 14 17 L10 15 C11.5 11.5 15.5 9 20 9 Z" fill="#7dd3fc"/>
        <path d="M34 14.5 L36.5 19 L36.5 27 L34.5 27 L34.5 19 Z" fill="#38bdf8"/>
        <circle cx="35.5" cy="27" r="1.5" fill="#38bdf8"/>
      </svg>
    </div>
    <!--<![endif]-->
    <img src="${EMAIL_LOGO_URL}" alt="D" width="28" height="28" style="display:block;margin:0 auto;width:28px;height:28px;border-radius:7px;border:none;outline:none;color:#ffffff;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:16px;font-weight:700;line-height:28px;text-align:center;" />
  </td>`;
}

/**
 * Sends a 6-character verification code email matching diu-sync-verification-email.html template
 * with the DIUSync official website logo in place of "D".
 */
export async function sendOtpEmail({
  to,
  otp,
  userName,
  action = "Security control",
  actionUrl,
}: SendOtpOptions): Promise<{
  success: boolean;
  simulated?: boolean;
  messageId?: string;
  error?: string;
}> {
  const cleanOtp = (otp || "").trim().toUpperCase();
  const otpChars = cleanOtp.padEnd(6, " ").slice(0, 6).split("");

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://diusync.com");

  const securityUrl = `${baseUrl}/main/system/security`;
  const effectiveActionUrl =
    actionUrl ||
    `${baseUrl}/main/system?code=${encodeURIComponent(cleanOtp)}&email=${encodeURIComponent(to)}`;

  const transportConfig = getEmailTransport();

  // If SMTP credentials are not yet configured in .env.local, log prominently for local testing
  if (!transportConfig) {
    console.log("\n=======================================================");
    console.log("🔐 [DIUSYNC ADMIN 2FA OTP CODE]");
    console.log(`➡️  To: ${to}`);
    console.log(`🎯  Action: ${action}`);
    console.log(`🔑  6-Character Code: >>> ${cleanOtp} <<<`);
    console.log(`🔗  Security URL: ${securityUrl}`);
    console.log("ℹ️  SMTP_USER or SMTP_PASS is not configured in .env.local.");
    console.log("    To send real emails, set SMTP_USER and SMTP_PASS.");
    console.log("=======================================================\n");

    return {
      success: true,
      simulated: true,
      messageId: "dev-simulated-" + Date.now(),
    };
  }

  try {
    const { transporter, user } = transportConfig;
    const from =
      process.env.SMTP_FROM || `"DIU Sync Security" <${user}>`;

    const htmlContent = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>Your DIU Sync verification code</title>
<style>
@media (max-width:600px){.card{border-radius:0!important}.pad{padding-left:22px!important;padding-right:22px!important}.h1{font-size:30px!important}.cell{font-size:26px!important;padding:14px 0!important}}
@media (prefers-color-scheme:dark){
 .bg{background:#0b0b0a!important}.card{background:#161614!important}.tx{color:#f4f3ee!important}.mut{color:#a3a29b!important}
 .soft{background:#222220!important}.codebox{background:#000000!important}.cell{background:#262623!important}
 .logo{background:#ffffff!important;color:#0e0e0c!important}.rule{border-color:#2a2a27!important}
}
</style></head>
<body class="bg" style="margin:0;padding:0;background:#efeee9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Your DIU Sync verification code is ${cleanOtp}. It is valid for 5 minutes and can be used once.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" bgcolor="#efeee9" style="background:#efeee9;"><tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" class="card" bgcolor="#ffffff" style="width:100%;max-width:560px;background:#ffffff;border-radius:24px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">

<!-- header -->
<tr><td class="pad" style="padding:36px 40px 0;">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
  ${renderEmailLogoCell()}
  <td class="tx" style="padding-left:12px;font:700 17px/1.2 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.2px;color:#0e0e0c;">DIU Sync<br><span class="mut" style="font:600 11px/1.6 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase;color:#6d6c66;">Security control</span></td>
 </tr></table>
</td></tr>

<!-- title -->
<tr><td class="pad" style="padding:40px 40px 0;">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="soft" bgcolor="#efeee9" style="background:#efeee9;border-radius:999px;padding:6px 12px;font:700 11px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:1.4px;text-transform:uppercase;color:#0e0e0c;"><span class="tx">${action}</span></td></tr></table>
 <h1 class="h1 tx" style="margin:18px 0 0;font:800 40px/1.02 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-1.8px;color:#0e0e0c;">Your verification code</h1>
 <p class="mut" style="margin:16px 0 0;font:400 16px/1.55 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#4a4944;">A verification request was started for your DIU Sync administrative account${userName ? ` (${userName})` : ""}. Enter this 6-character code to authorize it.</p>
</td></tr>

<!-- code -->
<tr><td class="pad" style="padding:28px 40px 0;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="codebox" bgcolor="#0e0e0c" style="background:#0e0e0c;border-radius:20px;"><tr><td style="padding:22px 22px 24px;">
  <p style="margin:0 0 14px;font:700 11px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#a3a29b;">6-character code</p>
  <!-- replace the six letters below with the generated code -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:16px 0;font:800 34px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[0]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:16px 0;font:800 34px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[1]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:16px 0;font:800 34px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[2]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:16px 0;font:800 34px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[3]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:16px 0;font:800 34px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[4]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:16px 0;font:800 34px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[5]}</td>
  </tr></table>
  <p style="margin:16px 0 0;font:500 13px/1.4 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#a3a29b;">Press and hold the code to copy it: <b style="color:#ffffff;letter-spacing:2px;font-family:Menlo,Consolas,monospace;">${cleanOtp}</b></p>
 </td></tr></table>
</td></tr>

<!-- clipboard hint -->
<tr><td class="pad" align="left" style="padding:24px 40px 0;">
 <p class="mut" style="margin:0;text-align:center;font:400 13px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">Copy the code and return to the tab. The website detects it from your clipboard.</p>
</td></tr>

<!-- notice -->
<tr><td class="pad" style="padding:28px 40px 0;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="soft" bgcolor="#efeee9" style="background:#efeee9;border-radius:16px;"><tr><td style="padding:18px 20px;">
  <p class="tx" style="margin:0;font:800 15px/1.3 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.2px;color:#0e0e0c;">Valid for 5 minutes only</p>
  <p class="mut" style="margin:6px 0 0;font:400 13.5px/1.55 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#4a4944;">This code works once. If you did not start this request, change your administrative password right away at <a class="tx" href="${securityUrl}" style="color:#0e0e0c;font-weight:800;text-decoration:underline;">Security Page</a> or contact security.</p>
 </td></tr></table>
</td></tr>

<!-- footer -->
<tr><td class="pad" style="padding:32px 40px 36px;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="rule" style="border-top:2px solid #efeee9;padding-top:20px;">
  <p class="tx" style="margin:0;font:700 13px/1.4 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">Daffodil International University &middot; DIU Sync Security Division</p>
  <p class="mut" style="margin:4px 0 0;font:400 12px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">Automated security message. Please do not reply to this email.</p>
 </td></tr></table>
</td></tr>
</table></td></tr></table>
</body></html>`;

    const info = await transporter.sendMail({
      from,
      to,
      subject: `Your DIU Sync verification code: ${cleanOtp}`,
      text: `Your DIU Sync verification code is ${cleanOtp}. It is valid for 5 minutes and can be used once.\n\nAction: ${action}\nSecurity Page: ${securityUrl}`,
      html: htmlContent,
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error: any) {
    console.error("Failed to send OTP email:", error);
    return {
      success: false,
      error: error.message || "Failed to send email via SMTP",
    };
  }
}

/**
 * Sends a clean 6-character email verification OTP specifically tailored for
 * DIU Sync contributor / community forms (works for both @diu.edu.bd and personal emails).
 */
export async function sendContributorFormOtpEmail({
  to,
  otp,
  formTitle,
}: {
  to: string;
  otp: string;
  formTitle: string;
}): Promise<{
  success: boolean;
  simulated?: boolean;
  messageId?: string;
  error?: string;
}> {
  const cleanOtp = (otp || "").trim().toUpperCase();
  const otpChars = cleanOtp.padEnd(6, " ").slice(0, 6).split("");
  const safeTitle = formTitle || "DIUSync Contributor Form";

  const transportConfig = getEmailTransport();
  if (!transportConfig) {
    console.log("\n=======================================================");
    console.log("📧 [DIUSYNC CONTRIBUTOR FORM EMAIL OTP]");
    console.log(`➡️  To: ${to}`);
    console.log(`📝  Form: ${safeTitle}`);
    console.log(`🔑  6-Character Code: >>> ${cleanOtp} <<<`);
    console.log("=======================================================\n");
    return {
      success: true,
      simulated: true,
      messageId: "dev-simulated-form-otp-" + Date.now(),
    };
  }

  try {
    const { transporter, user } = transportConfig;
    const from =
      process.env.SMTP_FROM || `"DIU Sync Contributors" <${user}>`;

    const htmlContent = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>Verify your email — DIU Sync</title>
<style>
@media (max-width:600px){.card{border-radius:0!important}.pad{padding-left:22px!important;padding-right:22px!important}.h1{font-size:28px!important}.cell{font-size:24px!important;padding:12px 0!important}}
@media (prefers-color-scheme:dark){
 .bg{background:#0b0b0a!important}.card{background:#161614!important}.tx{color:#f4f3ee!important}.mut{color:#a3a29b!important}
 .soft{background:#222220!important}.codebox{background:#000000!important}.cell{background:#262623!important}
 .rule{border-color:#2a2a27!important}
}
</style></head>
<body class="bg" style="margin:0;padding:0;background:#efeee9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Your email verification code for ${safeTitle} is ${cleanOtp}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" bgcolor="#efeee9" style="background:#efeee9;"><tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" class="card" bgcolor="#ffffff" style="width:100%;max-width:560px;background:#ffffff;border-radius:24px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">
<tr><td class="pad" style="padding:36px 40px 0;">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
  ${renderEmailLogoCell()}
  <td class="tx" style="padding-left:12px;font:700 17px/1.2 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.2px;color:#0e0e0c;">DIU Sync<br><span class="mut" style="font:600 11px/1.6 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase;color:#6d6c66;">Contributors &amp; Community</span></td>
 </tr></table>
</td></tr>
<tr><td class="pad" style="padding:34px 40px 0;">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="soft" bgcolor="#efeee9" style="background:#efeee9;border-radius:999px;padding:6px 12px;font:700 11px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:1.2px;text-transform:uppercase;color:#0e0e0c;"><span class="tx">Email Verification</span></td></tr></table>
 <h1 class="h1 tx" style="margin:18px 0 0;font:800 34px/1.08 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-1.2px;color:#0e0e0c;">Verify your email address</h1>
 <p class="mut" style="margin:14px 0 0;font:400 15.5px/1.55 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#4a4944;">Enter the 6-character code below on the <strong style="color:#0e0e0c;">${safeTitle}</strong> page to confirm your email before submitting.</p>
</td></tr>
<tr><td class="pad" style="padding:26px 40px 0;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="codebox" bgcolor="#0e0e0c" style="background:#0e0e0c;border-radius:20px;"><tr><td style="padding:22px 22px 24px;">
  <p style="margin:0 0 14px;font:700 11px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#a3a29b;">Verification Code</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:15px 0;font:800 30px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[0]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:15px 0;font:800 30px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[1]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:15px 0;font:800 30px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[2]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:15px 0;font:800 30px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[3]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:15px 0;font:800 30px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[4]}</td>
    <td width="3%" style="font-size:0;line-height:0;">&nbsp;</td>
    <td class="cell" align="center" width="14%" bgcolor="#262623" style="background:#262623;border-radius:12px;padding:15px 0;font:800 30px/1 Menlo,Consolas,'SF Mono','Courier New',monospace;color:#ffffff;">${otpChars[5]}</td>
  </tr></table>
  <p style="margin:16px 0 0;font:500 13px/1.4 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#a3a29b;">Code: <b style="color:#ffffff;letter-spacing:2px;font-family:Menlo,Consolas,monospace;">${cleanOtp}</b> (valid for 10 minutes)</p>
 </td></tr></table>
</td></tr>
<tr><td class="pad" style="padding:30px 40px 36px;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="rule" style="border-top:2px solid #efeee9;padding-top:18px;">
  <p class="tx" style="margin:0;font:700 13px/1.4 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">DIU Sync · https://diusync.com</p>
  <p class="mut" style="margin:4px 0 0;font:400 12px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">If you did not request this verification code, you can safely ignore this email.</p>
 </td></tr></table>
</td></tr>
</table></td></tr></table>
</body></html>`;

    const info = await transporter.sendMail({
      from,
      to,
      subject: `Verify your email (${cleanOtp}) — ${safeTitle}`,
      text: `Your email verification code for "${safeTitle}" is: ${cleanOtp}\n\nThis code is valid for 10 minutes.\n\nDIU Sync — https://diusync.com`,
      html: htmlContent,
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error: any) {
    console.error("Failed to send contributor form OTP email:", error);
    return {
      success: false,
      error: error.message || "Failed to send verification email via SMTP.",
    };
  }
}

/**
 * Sends a password reset email matching diu-sync-password-reset-email.html template
 * with DIUSync official website logo and clean design.
 */
export async function sendPasswordResetEmail({
  to,
  resetLink,
  userName,
  appName = "DIU Sync",
}: SendPasswordResetOptions): Promise<{
  success: boolean;
  simulated?: boolean;
  messageId?: string;
  error?: string;
}> {
  const transportConfig = getEmailTransport();

  if (!transportConfig) {
    console.log("\n=======================================================");
    console.log("🔑 [DIUSYNC PASSWORD RESET EMAIL]");
    console.log(`➡️  To: ${to}`);
    console.log(`🔗  Reset Link: ${resetLink}`);
    console.log("ℹ️  SMTP_USER or SMTP_PASS is not configured in .env.local.");
    console.log("    To send real emails, set SMTP_USER and SMTP_PASS.");
    console.log("=======================================================\n");

    return {
      success: true,
      simulated: true,
      messageId: "dev-simulated-reset-" + Date.now(),
    };
  }

  try {
    const { transporter, user } = transportConfig;
    const from =
      process.env.SMTP_FROM || `"DIU Sync Security" <${user}>`;

    const htmlContent = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>Reset your ${appName} password</title>
<style>
@media (max-width:600px){.card{border-radius:0!important}.pad{padding-left:22px!important;padding-right:22px!important}.h1{font-size:30px!important}}
@media (prefers-color-scheme:dark){
 .bg{background:#0b0b0a!important}.card{background:#161614!important}.tx{color:#f4f3ee!important}.mut{color:#a3a29b!important}
 .soft{background:#222220!important}.btna{background:#ffffff!important}.btn{color:#0e0e0c!important}
 .logo{background:#ffffff!important;color:#0e0e0c!important}.rule{border-color:#2a2a27!important}
}
</style></head>
<body class="bg" style="margin:0;padding:0;background:#efeee9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Follow this link to reset your ${appName} password for your ${to} account.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" bgcolor="#efeee9" style="background:#efeee9;"><tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" class="card" bgcolor="#ffffff" style="width:100%;max-width:560px;background:#ffffff;border-radius:24px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">

<!-- header -->
<tr><td class="pad" style="padding:36px 40px 0;">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
  ${renderEmailLogoCell()}
  <td class="tx" style="padding-left:12px;font:700 17px/1.2 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.2px;color:#0e0e0c;">DIU Sync<br><span class="mut" style="font:600 11px/1.6 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase;color:#6d6c66;">Account help</span></td>
 </tr></table>
</td></tr>

<!-- title -->
<tr><td class="pad" style="padding:40px 40px 0;">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="soft" bgcolor="#efeee9" style="background:#efeee9;border-radius:999px;padding:6px 12px;font:700 11px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:1.4px;text-transform:uppercase;color:#0e0e0c;"><span class="tx">Password reset</span></td></tr></table>
 <h1 class="h1 tx" style="margin:18px 0 0;font:800 40px/1.02 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-1.8px;color:#0e0e0c;">Reset your password</h1>
 <p class="mut" style="margin:16px 0 0;font:400 16px/1.55 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#4a4944;">Hello${userName ? ` <strong>${userName}</strong>` : ""},<br>Follow this link to reset your ${appName} password for your <b class="tx" style="color:#0e0e0c;">${to}</b> account.</p>
</td></tr>

<!-- button -->
<tr><td class="pad" style="padding:28px 40px 0;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="btna" align="center" bgcolor="#0e0e0c" style="background:#0e0e0c;border-radius:14px;">
  <a class="btn" href="${resetLink}" style="display:block;padding:18px 24px;font:800 16px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.2px;color:#ffffff;text-decoration:none;">Reset password &rarr;</a>
 </td></tr></table>
 <p class="mut" style="margin:16px 0 0;font:400 13px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;text-align:center;">Button not working? Contact the admin.</p>
</td></tr>

<!-- notice -->
<tr><td class="pad" style="padding:28px 40px 0;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="soft" bgcolor="#efeee9" style="background:#efeee9;border-radius:16px;"><tr><td style="padding:18px 20px;">
  <p class="tx" style="margin:0;font:800 15px/1.3 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.2px;color:#0e0e0c;">Didn&rsquo;t ask for this?</p>
  <p class="mut" style="margin:6px 0 0;font:400 13.5px/1.55 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#4a4944;">If you didn&rsquo;t ask to reset your password, you can ignore this email. Your password will stay the same.</p>
 </td></tr></table>
</td></tr>

<!-- footer -->
<tr><td class="pad" style="padding:32px 40px 36px;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="rule" style="border-top:2px solid #efeee9;padding-top:20px;">
  <p class="tx" style="margin:0;font:700 14px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">Thanks,<br>Your ${appName} team</p>
  <p class="mut" style="margin:10px 0 0;font:400 12px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">Daffodil International University &middot; Automated message. Please do not reply to this email.</p>
 </td></tr></table>
</td></tr>
</table></td></tr></table>
</body></html>`;

    const info = await transporter.sendMail({
      from,
      to,
      subject: `Reset your ${appName} password`,
      text: `Hello,\n\nFollow this link to reset your ${appName} password for your ${to} account:\n${resetLink}\n\nIf you did not ask to reset your password, you can ignore this email.\n\nThanks,\nYour ${appName} team`,
      html: htmlContent,
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error: any) {
    console.error("Failed to send password reset email:", error);
    return {
      success: false,
      error: error.message || "Failed to send email via SMTP",
    };
  }
}

export interface DeviceInfo {
  os: string;
  browser: string;
  deviceType: "Desktop" | "Mobile" | "Tablet" | "Unknown";
  summary: string;
}

export function parseUserAgent(ua: string): DeviceInfo {
  if (!ua) {
    return {
      os: "Unknown OS",
      browser: "Unknown Browser",
      deviceType: "Unknown",
      summary: "Web Browser",
    };
  }

  let os = "Unknown OS";
  if (/Windows NT 10/i.test(ua)) os = "Windows 10/11";
  else if (/Windows NT 6\.3/i.test(ua)) os = "Windows 8.1";
  else if (/Windows NT 6\.1/i.test(ua)) os = "Windows 7";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/iPhone/i.test(ua)) os = "iOS (iPhone)";
  else if (/iPad/i.test(ua)) os = "iPadOS (iPad)";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Macintosh|Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";
  else if (/CrOS/i.test(ua)) os = "ChromeOS";

  let browser = "Web Browser";
  if (/Edg\//i.test(ua)) browser = "Microsoft Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Google Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Mozilla Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Apple Safari";

  const deviceType: DeviceInfo["deviceType"] = /Mobile|iPhone|Android/i.test(ua)
    ? /Tablet|iPad/i.test(ua)
      ? "Tablet"
      : "Mobile"
    : "Desktop";

  return {
    os,
    browser,
    deviceType,
    summary: `${browser} on ${os}`,
  };
}

export function getClientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  return "127.0.0.1";
}

export async function resolveLocation(request: Request, ip: string): Promise<string> {
  const city = request.headers.get("x-vercel-ip-city");
  const vercelCountry = request.headers.get("x-vercel-ip-country");
  const cfCountry = request.headers.get("cf-ipcountry");

  if (city && (vercelCountry || cfCountry)) {
    return `${decodeURIComponent(city)}, ${vercelCountry || cfCountry}`;
  }
  if (cfCountry && cfCountry !== "XX" && cfCountry !== "T1") {
    return cfCountry === "BD" ? "Dhaka, Bangladesh" : cfCountry;
  }
  if (vercelCountry) {
    return vercelCountry === "BD" ? "Dhaka, Bangladesh" : vercelCountry;
  }

  // Check if private / loopback IP
  if (
    !ip ||
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip === "localhost" ||
    ip.startsWith("192.168.") ||
    ip.startsWith("10.") ||
    ip.startsWith("172.")
  ) {
    return "Dhaka, Bangladesh (Local Network)";
  }

  // Fast external IP-API lookup with 1.2s timeout
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,regionName,city`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data.status === "success") {
        const parts = [data.city, data.regionName, data.country].filter(Boolean);
        if (parts.length > 0) return parts.join(", ");
      }
    }
  } catch {
    // ignore
  }

  return "Dhaka, Bangladesh";
}

export interface SendLoginAlertOptions {
  to: string;
  ip: string;
  userAgent: string;
  location?: string;
  dateStr?: string;
  timeStr?: string;
  authMethod?: string;
}

/**
 * Sends a security login alert email when an admin logs into the DIUSync administrative panel.
 * Contains IP, approximate location, date, time, device, browser, and auth method.
 */
export async function sendLoginAlertEmail({
  to,
  ip,
  userAgent,
  location = "Dhaka, Bangladesh",
  dateStr,
  timeStr,
  authMethod = "Two-Step Verification (Email OTP)",
}: SendLoginAlertOptions): Promise<{
  success: boolean;
  simulated?: boolean;
  messageId?: string;
  error?: string;
}> {
  const now = new Date();
  const finalDate =
    dateStr ||
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(now);

  const finalTime =
    timeStr ||
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(now) + " (BST, GMT+6)";

  const device = parseUserAgent(userAgent);
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://diusync.com");
  const securityUrl = `${baseUrl}/main/system/security`;

  const transportConfig = getEmailTransport();

  if (!transportConfig) {
    console.log("\n=======================================================");
    console.log("🚨 [DIUSYNC ADMIN LOGIN ALERT EMAIL]");
    console.log(`➡️  To: ${to}`);
    console.log(`📍  Location: ${location}`);
    console.log(`🌐  IP Address: ${ip}`);
    console.log(`💻  Device: ${device.summary}`);
    console.log(`🕒  Time: ${finalDate} at ${finalTime}`);
    console.log(`🔑  Method: ${authMethod}`);
    console.log("ℹ️  SMTP_USER or SMTP_PASS is not configured in .env.local.");
    console.log("=======================================================\n");

    return {
      success: true,
      simulated: true,
      messageId: "dev-simulated-login-alert-" + Date.now(),
    };
  }

  try {
    const { transporter, user } = transportConfig;
    const from = process.env.SMTP_FROM || `"DIU Sync Security" <${user}>`;

    const htmlContent = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>Security Alert: New sign-in to DIU Sync</title>
<style>
@media (max-width:600px){.card{border-radius:0!important}.pad{padding-left:22px!important;padding-right:22px!important}.h1{font-size:28px!important}}
@media (prefers-color-scheme:dark){
 .bg{background:#0b0b0a!important}.card{background:#161614!important}.tx{color:#f4f3ee!important}.mut{color:#a3a29b!important}
 .soft{background:#222220!important}.btna{background:#ffffff!important}.btn{color:#0e0e0c!important}
 .logo{background:#ffffff!important;color:#0e0e0c!important}.rule{border-color:#2a2a27!important}
 .alert-badge{background:#341519!important;color:#ff737d!important}
}
</style></head>
<body class="bg" style="margin:0;padding:0;background:#efeee9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">New sign-in detected for ${to} from ${device.summary} (${ip}).</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" bgcolor="#efeee9" style="background:#efeee9;"><tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" class="card" bgcolor="#ffffff" style="width:100%;max-width:560px;background:#ffffff;border-radius:24px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">

<!-- header -->
<tr><td class="pad" style="padding:36px 40px 0;">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
  ${renderEmailLogoCell()}
  <td class="tx" style="padding-left:12px;font:700 17px/1.2 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.2px;color:#0e0e0c;">DIU Sync<br><span class="mut" style="font:600 11px/1.6 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase;color:#6d6c66;">Security Monitor</span></td>
 </tr></table>
</td></tr>

<!-- title -->
<tr><td class="pad" style="padding:36px 40px 0;">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="alert-badge" bgcolor="#fde6e8" style="background:#fde6e8;border-radius:999px;padding:6px 14px;font:700 11.5px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:1.3px;text-transform:uppercase;color:#d1242f;"><span>New sign-in detected</span></td></tr></table>
 <h1 class="h1 tx" style="margin:18px 0 0;font:800 36px/1.05 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-1.6px;color:#0e0e0c;">New login to admin panel</h1>
 <p class="mut" style="margin:14px 0 0;font:400 15.5px/1.55 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#4a4944;">Your account <strong class="tx" style="color:#0e0e0c;">${to}</strong> was just used to sign in to the DIU Sync administrative portal.</p>
</td></tr>

<!-- details card -->
<tr><td class="pad" style="padding:24px 40px 0;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="soft" bgcolor="#f7f6f2" style="background:#f7f6f2;border-radius:18px;border:1px solid #e5e3dc;">
  <tr><td style="padding:20px 22px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td class="mut" style="padding:7px 0;font:600 13px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;width:130px;">Device &amp; Browser</td>
        <td class="tx" style="padding:7px 0;font:700 13.5px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">${device.summary}</td>
      </tr>
      <tr>
        <td class="mut" style="padding:7px 0;font:600 13px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">IP Address</td>
        <td class="tx" style="padding:7px 0;font:700 13.5px/1.4 'Geist Mono',Courier,monospace;color:#0e0e0c;">${ip}</td>
      </tr>
      <tr>
        <td class="mut" style="padding:7px 0;font:600 13px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">Location</td>
        <td class="tx" style="padding:7px 0;font:700 13.5px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">${location}</td>
      </tr>
      <tr>
        <td class="mut" style="padding:7px 0;font:600 13px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">Date</td>
        <td class="tx" style="padding:7px 0;font:700 13.5px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">${finalDate}</td>
      </tr>
      <tr>
        <td class="mut" style="padding:7px 0;font:600 13px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">Time</td>
        <td class="tx" style="padding:7px 0;font:700 13.5px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">${finalTime}</td>
      </tr>
      <tr>
        <td class="mut" style="padding:7px 0;font:600 13px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">Auth Method</td>
        <td class="tx" style="padding:7px 0;font:700 13.5px 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">${authMethod}</td>
      </tr>
    </table>
  </td></tr>
 </table>
</td></tr>

<!-- security notice & button -->
<tr><td class="pad" style="padding:24px 40px 0;">
 <p class="mut" style="margin:0 0 16px;font:400 14px/1.55 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#4a4944;">If this was you, no action is needed. If you did not sign in or suspect unauthorized activity, immediately review your security settings and change your password.</p>
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="btna" align="center" bgcolor="#0e0e0c" style="background:#0e0e0c;border-radius:14px;">
  <a class="btn" href="${securityUrl}" style="display:block;padding:16px 24px;font:800 15px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.2px;color:#ffffff;text-decoration:none;">Open Security Dashboard &rarr;</a>
 </td></tr></table>
</td></tr>

<!-- footer -->
<tr><td class="pad" style="padding:32px 40px 36px;">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="rule" style="border-top:2px solid #efeee9;padding-top:20px;">
  <p class="tx" style="margin:0;font:700 14px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0e0e0c;">DIU Sync Security</p>
  <p class="mut" style="margin:8px 0 0;font:400 12px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#6d6c66;">Daffodil International University &middot; Automated security notice sent to all administrative logins.</p>
 </td></tr></table>
</td></tr>
</table></td></tr></table>
</body></html>`;

    const info = await transporter.sendMail({
      from,
      to,
      subject: `Security Alert: New Sign-In to DIU Sync Admin (${device.summary})`,
      text: `Security Alert: New Sign-In Detected\n\nAccount: ${to}\nDevice: ${device.summary}\nIP Address: ${ip}\nLocation: ${location}\nDate: ${finalDate}\nTime: ${finalTime}\nMethod: ${authMethod}\n\nIf this was not you, change your password immediately at ${securityUrl}`,
      html: htmlContent,
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error: any) {
    console.error("Failed to send login alert email:", error);
    return {
      success: false,
      error: error.message || "Failed to send email via SMTP",
    };
  }
}
