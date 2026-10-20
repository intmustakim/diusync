/**
 * DIU Community Auto-Moderation & Content Protection Engine
 * - Real-time Bad-word & Slang Filter (Unicode Bangla, Romanized Bangla & English)
 * - Phishing, Scam, Gambling & Malicious Link Detection
 * - Allowed Whitelist for Campus Academic & Tech Resources
 * - Strike System & Automatic Community Safety Rules
 */

// Trusted Academic, Tech & Official Domains
export const ALLOWED_DOMAINS = [
  "diusync.com",
  "diusync",
  "daffodilvarsity.edu.bd",
  "diu.edu.bd",
  "github.com",
  "gitlab.com",
  "google.com",
  "drive.google.com",
  "docs.google.com",
  "meet.google.com",
  "forms.gle",
  "youtube.com",
  "youtu.be",
  "wikipedia.org",
  "stackoverflow.com",
  "w3schools.com",
  "geeksforgeeks.org",
  "medium.com",
  "notion.so",
  "canva.com",
  "figma.com",
  "linkedin.com",
  "facebook.com",
  "zoom.us",
  "kaggle.com",
  "leetcode.com",
  "coursera.org",
  "localhost",
  "127.0.0.1",
];

// Known Gambling & Betting Sites Targeting Students
const GAMBLING_PATTERNS: RegExp[] = [
  /1xbet/i,
  /bet365/i,
  /melbet/i,
  /parimatch/i,
  /babu88/i,
  /bajilive/i,
  /krikya/i,
  /jeetbuzz/i,
  /nagad88/i,
  /mcw(?:casino|bet)?/i,
  /casinobet/i,
  /linebet/i,
  /mostbet/i,
  /crazytime/i,
  /mega(?:casino|pari)/i,
  /betway/i,
  /dafabet/i,
];

// Scam, Free Recharge / Diamond / Gift Card Phishing Keywords
const PHISHING_KEYWORDS: RegExp[] = [
  /free[\s_-]*diamond/i,
  /free[\s_-]*recharge/i,
  /free[\s_-]*crypto/i,
  /free[\s_-]*nitro/i,
  /airdrop[\s_-]*free/i,
  /free[\s_-]*gift[\s_-]*card/i,
  /free[\s_-]*robux/i,
  /click[\s_-]*here[\s_-]*to[\s_-]*claim/i,
  /earn[\s_-]*(?:[0-9]+|money)[\s_-]*daily/i,
  /t\.me\/(?:free|joinchat|airdrop|crypto|bonus)/i,
  /telegram\.me\/(?:free|joinchat|airdrop)/i,
  /wa\.me\/(?:free|joinchat)/i,
  /login[\s_-]*diu/i,
  /diu[\s_-]*portal[\s_-]*(?:verify|login|update)/i,
  /daffodil[\s_-]*(?:verify|portal[\s_-]*login)/i,
];

// Suspicious URL Shorteners (frequently used in phishing spam)
const SUSPICIOUS_SHORTENERS: RegExp[] = [
  /bit\.ly/i,
  /tinyurl\.com/i,
  /cutt\.ly/i,
  /is\.gd/i,
  /rb\.gy/i,
  /shorturl\.at/i,
  /t\.co/i,
];

// Bangla & English Profanity, Abusive Language & Slangs
const BANNED_PATTERNS: RegExp[] = [
  // 1. Unicode Bangla Abusive Words
  /বাল/i,
  /বালছাল/i,
  /মাদারচোদ/i,
  /বোকাচোদা/i,
  /বকাচোদা/i,
  /চোদা/i,
  /চুদি/i,
  /চুদির/i,
  /খানকি/i,
  /মাগি/i,
  /হারামি/i,
  /হারামজাদা/i,
  /শুয়োরের\s*বাচ্চা/i,
  /শুয়োর/i,
  /বেশ্যা/i,
  /গান্ডু/i,
  /কুত্তার\s*বাচ্চা/i,
  /কুত্তা/i,
  /ভোদাই/i,

  // 2. Phonetic & Romanized Bangla Slangs
  /\bb[a@*]+[l1]\b/i, // bal
  /\bb[a@*]+[l1]s[a@*]+[l1]\b/i, // balsal
  /\bb[o0*]+k[a@*]+ch[o0*]+d[a@*]\b/i, // bokachoda
  /\bb[o0*]+k[a@*]+ch[u0*]+d[a@*]\b/i, // bokachuda
  /\bch[o0*]+d[a@*]\b/i, // choda
  /\bch[u0*]+d[a@*]\b/i, // chuda
  /\bch[u0*]+d[i1*]\b/i, // chudi
  /\bch[u0*]+d[i1*]r\s*bh[a@*][i1]\b/i, // chudirbhai
  /\bkh[a@*]nk[i1*]r?\s*p[o0*][l1][a@*]\b/i, // khankir pola
  /\bkh[a@*]nk[i1*]r?\b/i, // khankir
  /\bm[a@*]g[i1*]\s*p[o0*][l1][a@*]\b/i,
  /\bm[a@*]g[i1*]\b/i, // magi
  /\bm[a@*]d[a@*]rch[o0*]+d\b/i, // madarchod
  /\bh[a@*]r[a@*]m[i1*]\b/i, // harami
  /\bh[a@*]r[a@*]mj[a@*]d[a@*]\b/i, // haramjada
  /\bg[a@*]nd[u0*]\b/i, // gandu
  /\bb[a@*][i1]nch[o0*]+d\b/i, // bainchod
  /\bbe[i1]nch[o0*]+d\b/i, // beinchod
  /\bk[u0*]tt[a@*]r\s*b[a@*]ch[a@*]\b/i,
  /\bk[u0*]tt[a@*]\b/i,
  /\bsh[a@*][l1][a@*]\b/i, // shala
  /\bp[o0*]dm[a@*]r[a@*]n[i1*]\b/i,
  /\bt[o0*]r\s+m[a@*]r[e@*]\b/i,
  /\bvh?od[a@*][i1]?\b/i, // voda, bhodai

  // 3. English Profanities & Slangs
  /\bf+[\s*._-]*u+[\s*._-]*c+[\s*._-]*k+/i, // fuck, f*ck, f.u.c.k
  /\bm+[\s*._-]*o+[\s*._-]*t+[\s*._-]*h+[\s*._-]*e+[\s*._-]*r+[\s*._-]*f+/i, // motherfucker
  /\bb+[\s*._-]*i+[\s*._-]*t+[\s*._-]*c+[\s*._-]*h+/i, // bitch
  /\bb+[\s*._-]*a+[\s*._-]*s+[\s*._-]*t+[\s*._-]*a+[\s*._-]*r+[\s*._-]*d+/i, // bastard
  /\ba+[\s*._-]*s+[\s*._-]*s+[\s*._-]*h+[\s*._-]*o+[\s*._-]*l+[\s*._-]*e+/i, // asshole
  /\bs+[\s*._-]*h+[\s*._-]*i+[\s*._-]*t+/i, // shit
  /\bd+[\s*._-]*i+[\s*._-]*c+[\s*._-]*k+/i, // dick
  /\bp+[\s*._-]*u+[\s*._-]*s+[\s*._-]*s+[\s*._-]*y+/i, // pussy
  /\bc+[\s*._-]*u+[\s*._-]*n+[\s*._-]*t+/i, // cunt
  /\bw+[\s*._-]*h+[\s*._-]*o+[\s*._-]*r+[\s*._-]*e+/i, // whore
  /\bs+[\s*._-]*l+[\s*._-]*u+[\s*._-]*t+/i, // slut
  /\bf+[\s*._-]*a+[\s*._-]*g+[\s*._-]*g+[\s*._-]*o+[\s*._-]*t+/i, // faggot
  /\bn+[\s*._-]*i+[\s*._-]*g+[\s*._-]*g+[\s*._-]*e+[\s*._-]*r+/i, // n-word
];

export interface ModerationResult {
  isAllowed: boolean;
  reason?: "slang" | "phishing_link" | "unauthorized_link" | "spam";
  details?: string;
  offendingTerm?: string;
}

/**
 * Checks if the text contains phishing, gambling, or malicious scam keywords/links
 */
export function containsPhishingOrScam(text: string): { isPhishing: boolean; matchedTerm?: string; reason?: string } {
  if (!text) return { isPhishing: false };

  // 1. Gambling Sites
  for (const pattern of GAMBLING_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      return {
        isPhishing: true,
        matchedTerm: match[0],
        reason: "Gambling, betting, and casino links are strictly prohibited in DIU Community.",
      };
    }
  }

  // 2. Free Scam / Phishing Keywords
  for (const pattern of PHISHING_KEYWORDS) {
    const match = text.match(pattern);
    if (match) {
      return {
        isPhishing: true,
        matchedTerm: match[0],
        reason: "Suspected phishing or fraudulent free gift/airdrop scheme detected.",
      };
    }
  }

  // 3. Suspicious URL Shorteners
  for (const pattern of SUSPICIOUS_SHORTENERS) {
    const match = text.match(pattern);
    if (match) {
      return {
        isPhishing: true,
        matchedTerm: match[0],
        reason: "Masked URL shorteners are not allowed due to phishing and malware prevention rules.",
      };
    }
  }

  return { isPhishing: false };
}

/**
 * Checks for abusive language / slang in Bangla & English
 */
export function containsBadWords(text: string): { hasBadWords: boolean; matchedWord?: string } {
  if (!text) return { hasBadWords: false };

  // Normalize repeated characters (e.g. "fuuuuck" -> "fuck", "baaaal" -> "bal")
  const normalized = text.toLowerCase().replace(/(.)\1{2,}/g, "$1$1");

  for (const pattern of BANNED_PATTERNS) {
    const match = normalized.match(pattern);
    if (match) {
      return { hasBadWords: true, matchedWord: match[0] };
    }
  }

  return { hasBadWords: false };
}

/**
 * Extracts and inspects external URLs
 */
export function checkUnauthorizedLinks(text: string): { hasUnauthorized: boolean; offendingUrl?: string } {
  if (!text) return { hasUnauthorized: false };

  const urlRegex = /(?:https?:\/\/|www\.)[^\s/$.?#].[^\s]*|[a-zA-Z0-9-]+\.(?:com|org|net|edu|bd|io|xyz|app|site|live|top|me|info|biz|cc|online|store)(?:\/[^\s]*)?/gi;
  const matches = text.match(urlRegex);

  if (!matches || matches.length === 0) {
    return { hasUnauthorized: false };
  }

  for (const rawUrl of matches) {
    const cleanUrl = rawUrl.toLowerCase().trim();

    // Check against allowed whitelist
    const isAllowed = ALLOWED_DOMAINS.some((domain) => {
      return (
        cleanUrl.includes(`://${domain}`) ||
        cleanUrl.includes(`www.${domain}`) ||
        cleanUrl.startsWith(domain) ||
        cleanUrl.includes(`.${domain}`)
      );
    });

    if (!isAllowed) {
      return { hasUnauthorized: true, offendingUrl: rawUrl };
    }
  }

  return { hasUnauthorized: false };
}

/**
 * Master Content Inspector for DIU Community
 */
export function inspectMessageContent(text: string): ModerationResult {
  if (!text || !text.trim()) {
    return { isAllowed: true };
  }

  // 1. Phishing & Malicious links (Highest Severity)
  const phishingCheck = containsPhishingOrScam(text);
  if (phishingCheck.isPhishing) {
    return {
      isAllowed: false,
      reason: "phishing_link",
      details: phishingCheck.reason || "Phishing or malicious scam content detected.",
      offendingTerm: phishingCheck.matchedTerm,
    };
  }

  // 2. Abusive words & profanities (High Severity)
  const badWordCheck = containsBadWords(text);
  if (badWordCheck.hasBadWords) {
    return {
      isAllowed: false,
      reason: "slang",
      details: "Inappropriate or abusive language is strictly prohibited in DIU Community.",
      offendingTerm: badWordCheck.matchedWord,
    };
  }

  // 3. Unauthorized External Links
  const linkCheck = checkUnauthorizedLinks(text);
  if (linkCheck.hasUnauthorized) {
    return {
      isAllowed: false,
      reason: "unauthorized_link",
      details: `Unauthorized external link (${linkCheck.offendingUrl}) is not permitted. Only verified DIU & trusted academic links are allowed.`,
      offendingTerm: linkCheck.offendingUrl,
    };
  }

  return { isAllowed: true };
}

/**
 * Replaces offensive terms with asterisks for sanitized displays
 */
export function censorBadWords(text: string): string {
  if (!text) return "";
  let clean = text;
  for (const pattern of BANNED_PATTERNS) {
    clean = clean.replace(pattern, "***");
  }
  return clean;
}
