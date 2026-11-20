/**
 * DIUSync Official High-Impact Responsive Email Campaign Template
 * 1:1 Pixel-Perfect Parity with C:\Users\nursa\Downloads\diu-sync-email.html
 * Tested across Gmail, Outlook (MSO), Apple Mail, and mobile responsive viewports.
 */

export interface CampaignFeatureItem {
  number?: string;
  title: string;
  description: string;
}

export interface CampaignTemplateOptions {
  title?: string;
  preheader?: string;
  badgeText?: string;
  tagText?: string;
  headline?: string;
  headlineHtml?: string;
  greeting?: string;
  content?: string;
  sectionTitle?: string;
  features?: CampaignFeatureItem[];
  ctaText?: string;
  ctaUrl?: string;
  recipientEmail?: string;
}

export const DEFAULT_CAMPAIGN_FEATURES: CampaignFeatureItem[] = [
  {
    number: "01",
    title: "Real-Time Routine Tracker",
    description: "Instantly check your section schedule, room shifts, and teacher assignments.",
  },
  {
    number: "02",
    title: "Digital Question Bank",
    description: "Search 15+ years of DIU mid & final exam papers with verified digital formulas.",
  },
  {
    number: "03",
    title: "Campus Directory & Notes",
    description: "Direct faculty initials lookup, CR contact access, and peer hand notes.",
  },
];

export function renderCampaignHtml({
  title = "Fall 2026 Class & Exam Routine is Ready",
  preheader = "Routine tracker, question bank & campus directory — all in one portal.",
  badgeText = "Official Update",
  tagText = "New Semester · Fall 2026",
  headline,
  headlineHtml,
  greeting = "Hello DIUians,",
  content = `DIU Sync has been fully updated for the new semester. Browse your complete <strong style="color:#0B0B0F;">class schedule</strong>, track <strong style="color:#0B0B0F;">room changes</strong>, and view <strong style="color:#0B0B0F;">faculty initials</strong> in real-time.\n\nSection routine, previous exam question papers, or teacher consultation hours — everything is in one seamless portal.`,
  sectionTitle = "What you can do right now",
  features = DEFAULT_CAMPAIGN_FEATURES,
  ctaText = "Open DIU Sync Portal",
  ctaUrl = "https://diusync.com",
  recipientEmail,
}: CampaignTemplateOptions = {}): string {
  // Format headline with iconic #C8F23C accent
  let finalHeadline = headlineHtml;
  if (!finalHeadline) {
    const rawHeadline = headline || "Class & Exam\nRoutine is\nReady.";
    if (rawHeadline.includes("<span") || rawHeadline.includes("<br")) {
      finalHeadline = rawHeadline;
    } else {
      const lines = rawHeadline.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length > 1) {
        const lastLine = lines.pop()!;
        finalHeadline = `${lines.join("<br>")}<br><span style="color:#C8F23C;">${lastLine}</span>`;
      } else {
        const words = rawHeadline.split(" ");
        if (words.length > 1) {
          const lastWord = words.pop()!;
          finalHeadline = `${words.join(" ")} <span style="color:#C8F23C;">${lastWord}</span>`;
        } else {
          finalHeadline = `<span style="color:#C8F23C;">${rawHeadline}</span>`;
        }
      }
    }
  }

  // Format body content paragraphs
  const formattedContent = content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, idx) => {
      const isLast = idx === content.split(/\n\s*\n/).filter(Boolean).length - 1;
      const margin = isLast ? "margin:0;" : "margin:0 0 14px;";
      // Convert markdown **text** to <strong style="color:#0B0B0F;">text</strong>
      const strongFormatted = p.replace(
        /\*\*(.*?)\*\*/g,
        '<strong style="color:#0B0B0F;">$1</strong>'
      );
      return `<p style="${margin}font-size:15px;line-height:25px;color:#4A4A55;">${strongFormatted.replace(
        /\n/g,
        "<br>"
      )}</p>`;
    })
    .join("\n        ");

  // Format Feature cards (01, 02, 03) matching 1:1 reference styling
  const featureCardsHtml = features
    .map((f, idx) => {
      const num = f.number || `0${idx + 1}`.slice(-2);
      const isLast = idx === features.length - 1;
      const padding = isLast ? "padding:0 40px;" : "padding:0 40px 12px;";

      return `<!-- Feature ${num} -->
    <tr>
      <td class="px" style="${padding}">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F6F6F1;border-radius:16px;">
          <tr>
            <td width="76" valign="top" style="padding:22px 0 22px 22px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                <td width="40" height="40" align="center" valign="middle" style="background:#0B0B0F;border-radius:12px;font-size:14px;font-weight:900;color:#C8F23C;line-height:40px;">${num}</td>
              </tr></table>
            </td>
            <td valign="top" style="padding:22px 22px 22px 0;">
              <div style="font-size:17px;font-weight:800;color:#0B0B0F;letter-spacing:-0.3px;">${f.title}</div>
              <div style="margin-top:6px;font-size:14px;line-height:21px;color:#6B6B76;">${f.description}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
    })
    .join("\n\n    ");

  const cleanCtaText = ctaText.replace(/→|\s*->\s*$/g, "").trim();
  const domainText = ctaUrl.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${title}</title>
<style>
  body { margin:0; padding:0; background:#E9E9E3; }
  a { text-decoration:none; }
  @media only screen and (max-width:620px) {
    .container { width:100% !important; border-radius:0 !important; }
    .outer { padding:0 !important; }
    .px { padding-left:24px !important; padding-right:24px !important; }
    .h1 { font-size:38px !important; line-height:40px !important; }
    .btn a { display:block !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#E9E9E3;">

<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#E9E9E3;font-size:1px;line-height:1px;">
  ${preheader} &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
</div>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#E9E9E3;">
<tr><td class="outer" align="center" style="padding:40px 12px;">

  <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:#FFFFFF;border-radius:24px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">

    <!-- Hero (header + headline) -->
    <tr>
      <td bgcolor="#0B0B0F" style="background-color:#0B0B0F;background-image:radial-gradient(circle at 100% 0%, rgba(200,242,60,0.28) 0%, rgba(200,242,60,0) 45%);">

        <!-- Top bar -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td class="px" style="padding:28px 40px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td width="38" height="38" align="center" valign="middle" style="background:#C8F23C;border-radius:11px;font-size:19px;font-weight:900;color:#0B0B0F;line-height:38px;">D</td>
                        <td style="padding-left:12px;">
                          <div style="font-size:16px;font-weight:800;color:#FFFFFF;letter-spacing:-0.2px;line-height:18px;">DIU Sync</div>
                          <div style="font-size:11px;color:#8E8E99;line-height:15px;">Daffodil International University</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:6px 12px;background:rgba(200,242,60,0.12);border:1px solid rgba(200,242,60,0.35);border-radius:999px;font-size:10px;font-weight:800;letter-spacing:1.4px;color:#C8F23C;text-transform:uppercase;">${badgeText}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Headline -->
          <tr>
            <td class="px" style="padding:56px 40px 56px;">
              <div style="font-size:12px;font-weight:800;letter-spacing:2.4px;color:#C8F23C;text-transform:uppercase;margin-bottom:18px;">${tagText}</div>
              <h1 class="h1" style="margin:0;font-size:48px;line-height:49px;font-weight:900;letter-spacing:-2px;color:#FFFFFF;">
                ${finalHeadline}
              </h1>
            </td>
          </tr>
        </table>

      </td>
    </tr>

    <!-- Intro -->
    <tr>
      <td class="px" style="padding:44px 40px 0;">
        ${greeting ? `<p style="margin:0 0 16px;font-size:18px;font-weight:800;color:#0B0B0F;letter-spacing:-0.3px;">${greeting}</p>` : ""}
        ${formattedContent}
      </td>
    </tr>

    <!-- Section label -->
    ${
      sectionTitle
        ? `<tr>
      <td class="px" style="padding:44px 40px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td style="font-size:11px;font-weight:800;letter-spacing:2.2px;color:#0B0B0F;text-transform:uppercase;white-space:nowrap;padding-right:14px;">${sectionTitle}</td>
            <td width="100%" style="border-bottom:2px solid #0B0B0F;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
        </table>
      </td>
    </tr>`
        : ""
    }

    ${featureCardsHtml}

    <!-- CTA -->
    <tr>
      <td class="px btn" align="center" style="padding:44px 40px 14px;">
        <!--[if mso]>
        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${ctaUrl}" style="height:58px;v-text-anchor:middle;width:320px;" arcsize="28%" fillcolor="#0B0B0F" stroke="f">
        <w:anchorlock/><center style="color:#C8F23C;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${cleanCtaText} →</center>
        </v:roundrect>
        <![endif]-->
        <!--[if !mso]><!-- -->
        <a href="${ctaUrl}" target="_blank" style="display:inline-block;background:#0B0B0F;color:#C8F23C;font-size:16px;font-weight:800;letter-spacing:0.2px;padding:19px 44px;border-radius:16px;box-shadow:0 8px 20px rgba(11,11,15,0.22);">${cleanCtaText}&nbsp;&nbsp;→</a>
        <!--<![endif]-->
      </td>
    </tr>
    <tr>
      <td class="px" align="center" style="padding:0 40px 48px;font-size:13px;color:#8A8A95;">
        Or visit <a href="${ctaUrl}" target="_blank" style="color:#0B0B0F;font-weight:800;text-decoration:underline;">${domainText}</a>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td class="px" style="padding:30px 40px 34px;background:#F6F6F1;border-top:1px solid #E6E6DF;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;">
          <tr>
            <td width="22" height="22" align="center" valign="middle" style="background:#0B0B0F;border-radius:7px;font-size:11px;font-weight:900;color:#C8F23C;line-height:22px;">D</td>
            <td style="padding-left:8px;font-size:13px;font-weight:800;color:#0B0B0F;">DIU Sync Academic Platform</td>
          </tr>
        </table>
        <div style="font-size:12px;line-height:19px;color:#6B6B76;">Built for the students and faculty of Daffodil International University.</div>
        ${
          recipientEmail
            ? `<div style="margin-top:6px;font-size:11.5px;color:#787770;">Sent to: <strong>${recipientEmail}</strong></div>`
            : ""
        }
        <div style="margin-top:14px;font-size:11px;line-height:17px;color:#9A9AA5;">You received this academic announcement because your email is listed in the DIU campus directory. To manage your preferences, please visit the portal settings.</div>
      </td>
    </tr>

  </table>

</td></tr>
</table>
</body>
</html>`;
}
export default renderCampaignHtml;
