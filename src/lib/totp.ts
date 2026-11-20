import crypto from "crypto";
import QRCode from "qrcode";

const B32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/**
 * Decodes a Base32 encoded string into a Buffer.
 */
function base32Decode(str: string): Buffer {
  const cleanStr = str.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let bits = 0;
  let val = 0;
  const out: number[] = [];

  for (let i = 0; i < cleanStr.length; i++) {
    const idx = B32_ALPHABET.indexOf(cleanStr[i]);
    if (idx === -1) continue;
    val = (val << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((val >> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(out);
}

/**
 * Encodes a Buffer into a Base32 string.
 */
function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let val = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i++) {
    val = (val << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += B32_ALPHABET[(val >> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += B32_ALPHABET[(val << (5 - bits)) & 31];
  }

  return output;
}

/**
 * Generates a random Base32 secret for Google Authenticator (TOTP).
 */
export function generateTotpSecret(byteLength = 20): string {
  const randomBytes = crypto.randomBytes(byteLength);
  return base32Encode(randomBytes);
}

/**
 * Generates a 6-digit TOTP code for a secret at a given timestamp.
 */
export function generateTotpCode(secret: string, timestamp = Date.now()): string {
  const key = base32Decode(secret);
  const counter = Math.floor(timestamp / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigInt64BE(BigInt(counter), 0);

  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;

  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return (code % 1000000).toString().padStart(6, "0");
}

/**
 * Verifies a 6-digit TOTP code with time-step window skew tolerance (±1 step = ±30s).
 */
export function verifyTotpCode(secret: string, candidateCode: string, window = 1): boolean {
  const cleanCode = candidateCode.trim().replace(/\s+/g, "");
  if (cleanCode.length !== 6 || !/^\d{6}$/.test(cleanCode)) {
    return false;
  }

  const now = Date.now();
  for (let errorWindow = -window; errorWindow <= window; errorWindow++) {
    const time = now + errorWindow * 30 * 1000;
    const expected = generateTotpCode(secret, time);
    if (expected === cleanCode) {
      return true;
    }
  }

  return false;
}

/**
 * Formats standard otpauth:// URI for Google Authenticator.
 */
export function getTotpUri(email: string, secret: string, issuer = "DIUSync"): string {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedEmail = encodeURIComponent(email);
  return `otpauth://totp/${encodedIssuer}:${encodedEmail}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

/**
 * Generates QR Code Data URL (PNG Base64) for scanning with Authenticator apps.
 */
export async function getTotpQrCodeDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, {
    margin: 2,
    width: 240,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  });
}
