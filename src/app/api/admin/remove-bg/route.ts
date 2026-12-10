import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";
import { verifyAdminRequest } from "@/lib/server-auth";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DEFAULT_DB_URL = "https://diusyncs-default-rtdb.firebaseio.com";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_HOSTS = new Set([
  "ibb.co",
  "i.ibb.co",
  "diusync.com",
  "www.diusync.com",
  "avatars.githubusercontent.com",
  "github.com",
  "lh3.googleusercontent.com",
  "firebasestorage.googleapis.com",
  "webbackend.daffodilvarsity.edu.bd",
  "faculty.daffodilvarsity.edu.bd",
]);

function isAllowedExternalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.startsWith("127.") ||
    host.startsWith("10.") ||
    host.startsWith("169.254.") ||
    host.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === "::1" ||
    host === "[::1]"
  ) {
    return false;
  }
  if (ALLOWED_IMAGE_HOSTS.has(host)) return true;
  return host.endsWith(".diusync.com") || host.endsWith(".ibb.co") || host.endsWith(".googleusercontent.com");
}

async function resolveImageBuffer(imageUrl: string): Promise<Buffer> {
  const trimmed = imageUrl.trim();

  // Direct Data URI support
  if (trimmed.startsWith("data:")) {
    const commaIdx = trimmed.indexOf(",");
    if (commaIdx === -1) throw new Error("Invalid data URL");
    return Buffer.from(trimmed.slice(commaIdx + 1), "base64");
  }

  // Handle /image/{id}.{ext} cleanly without localhost roundtrip deadlocks
  let cleanPath = trimmed;
  if (cleanPath.includes("/image/")) {
    cleanPath = cleanPath.substring(cleanPath.indexOf("/image/"));
  }
  const vanityMatch = cleanPath.match(/^\/image\/([a-zA-Z0-9_-]+)(?:\.([a-zA-Z0-9]+))?$/i);
  if (vanityMatch) {
    const [, id, rawExt] = vanityMatch;
    const ext = (rawExt || "jpg").toLowerCase();

    if (id.length <= 16 && !id.startsWith("community_")) {
      const ibbRes = await fetch(`https://i.ibb.co/${id}/image.${ext}`, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(15000),
      });
      if (ibbRes.ok) {
        return Buffer.from(await ibbRes.arrayBuffer());
      }
    }

    const dbBase = (
      process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
      process.env.FIREBASE_DATABASE_URL ||
      DEFAULT_DB_URL
    ).replace(/\/$/, "");
    const rtdbRes = await fetch(`${dbBase}/community/images/${id}.json`, {
      signal: AbortSignal.timeout(15000),
    });
    if (rtdbRes.ok) {
      const item = await rtdbRes.json();
      if (item && typeof item === "object" && item.data) {
        return Buffer.from(item.data, "base64");
      }
    }
    throw new Error("Could not resolve internal image asset");
  }

  // Regular HTTP(S) URL (strictly allowlisted, blocks private/metadata IPs)
  const parsed = new URL(trimmed);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Unsupported image protocol");
  }
  if (!isAllowedExternalHost(parsed.hostname)) {
    throw new Error("Untrusted external image host");
  }
  const res = await fetch(trimmed, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`Upstream image fetch returned ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

/**
 * POST /api/admin/remove-bg
 * Accepts either multipart FormData (`file`) or JSON (`{ imageUrl }`).
 * Returns transparent foreground cutout as `image/png`.
 */
export async function GET() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use POST with admin authorization." },
    { status: 405, headers: { Allow: "POST" } }
  );
}

export async function POST(req: NextRequest) {
  const authCheck = await verifyAdminRequest(req);
  if (!authCheck.authorized) return authCheck.response;

  const id = crypto.randomUUID();
  const tmpIn = path.join(os.tmpdir(), `diusync_bg_in_${id}.bin`);
  const tmpOut = path.join(os.tmpdir(), `diusync_bg_out_${id}.png`);

  try {
    let inputBuffer: Buffer | null = null;
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (file && typeof (file as Blob).arrayBuffer === "function") {
        inputBuffer = Buffer.from(await (file as Blob).arrayBuffer());
      }
    } else {
      const body = (await req.json().catch(() => null)) as { imageUrl?: string } | null;
      if (body?.imageUrl) {
        try {
          inputBuffer = await resolveImageBuffer(body.imageUrl);
        } catch (resolveErr: any) {
          const msg = resolveErr?.message || "Invalid imageUrl";
          const status = msg.includes("Untrusted") || msg.includes("Unsupported") || msg.includes("Invalid") ? 400 : 502;
          return NextResponse.json({ error: msg }, { status });
        }
      }
    }

    if (!inputBuffer || inputBuffer.length === 0) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }
    if (inputBuffer.length > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image exceeds 10 MB limit" }, { status: 413 });
    }

    await fs.writeFile(tmpIn, inputBuffer);
    const scriptPath = path.join(process.cwd(), "scripts", "remove_bg.py");

    const pyCandidates = process.platform === "win32" ? ["python", "py"] : ["python3", "python"];
    let completed = false;
    let lastErr = "";

    for (const pyBin of pyCandidates) {
      try {
        await execFileAsync(pyBin, [scriptPath, tmpIn, tmpOut], { timeout: 120000 });
        completed = true;
        break;
      } catch (e: unknown) {
        lastErr = e instanceof Error ? e.message : String(e);
      }
    }

    if (!completed) {
      return NextResponse.json(
        { error: "Server cutout unavailable", details: lastErr },
        { status: 503 }
      );
    }

    const pngBytes = await fs.readFile(tmpOut);
    return new NextResponse(pngBytes, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to remove background";
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    await fs.unlink(tmpIn).catch(() => {});
    await fs.unlink(tmpOut).catch(() => {});
  }
}
