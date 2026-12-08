import { NextResponse } from "next/server";
import { rtdbGet, rtdbIncrement, rtdbPut } from "@/lib/server-admin";
import { verifyAdminRequest } from "@/lib/server-auth";
import { verifyUploadToken } from "@/lib/notes";
import { isValidFormSlug, normalizeFormSlug } from "@/lib/contributor-forms";
import type { ContributorForm, ContributorFormResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

async function findFormBySlug(rawSlug: string): Promise<ContributorForm | null> {
  const normalized = normalizeFormSlug(rawSlug);
  if (!isValidFormSlug(normalized)) return null;

  const map = (await rtdbGet("contributorForms")) as Record<string, ContributorForm> | null;
  if (!map || typeof map !== "object") return null;

  for (const [id, item] of Object.entries(map)) {
    if (!item || typeof item !== "object") continue;
    const itemSlug = normalizeFormSlug(item.slug || "");
    if (itemSlug === normalized) {
      return { ...item, id: item.id || id, slug: itemSlug };
    }
  }
  return null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const form = await findFormBySlug(slug);

    if (!form) {
      return NextResponse.json(
        { error: "Form not found or invalid form code." },
        { status: 404 }
      );
    }

    // Draft forms are hidden from the public unless requested by an authenticated admin previewing it.
    if (form.status === "draft") {
      const authHeader = request.headers.get("authorization");
      let isAdminPreview = false;
      if (authHeader?.startsWith("Bearer ")) {
        const authResult = await verifyAdminRequest(request);
        isAdminPreview = authResult.authorized;
      }
      if (!isAdminPreview) {
        return NextResponse.json(
          { error: "This form is currently in draft mode." },
          { status: 404 }
        );
      }
    }

    return NextResponse.json({
      form: {
        ...form,
        questions: Array.isArray(form.questions) ? form.questions : [],
      },
    });
  } catch (error) {
    console.error("GET /api/contributor-forms/[slug] error:", error);
    return NextResponse.json(
      { error: "Failed to load form." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const form = await findFormBySlug(slug);

    if (!form) {
      return NextResponse.json(
        { error: "Form not found." },
        { status: 404 }
      );
    }

    if (form.status !== "active") {
      return NextResponse.json(
        {
          error:
            form.closedMessage ||
            "This form is currently not accepting new responses.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      submitterEmail?: string;
      verifiedEmailToken?: string;
      answers?: Record<string, string | string[]>;
    } | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid submission payload." },
        { status: 400 }
      );
    }

    const submitterEmail =
      typeof body.submitterEmail === "string"
        ? body.submitterEmail.trim().toLowerCase()
        : "";
    let emailVerified = false;

    if (form.collectEmail) {
      if (!submitterEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submitterEmail)) {
        return NextResponse.json(
          { error: "Please enter a valid email address." },
          { status: 400 }
        );
      }

      if (form.verifyEmailOtp) {
        const token =
          typeof body.verifiedEmailToken === "string"
            ? body.verifiedEmailToken.trim()
            : "";
        if (!token || !verifyUploadToken(submitterEmail, token)) {
          return NextResponse.json(
            {
              error:
                "Please verify your email address with the 6-character code before submitting.",
            },
            { status: 403 }
          );
        }
        emailVerified = true;
      }
    }

    const rawAnswers = body.answers && typeof body.answers === "object" ? body.answers : {};
    const sanitizedAnswers: Record<string, string | string[]> = {};
    let detectedName = "";

    for (const q of form.questions || []) {
      if (q.type === "section" || q.enabled === false) continue;
      const raw = rawAnswers[q.id];
      const disabledSet = new Set(q.disabledOptions || []);

      if (q.type === "checkboxes") {
        const list = (
          Array.isArray(raw)
            ? raw.map((item) => String(item).trim()).filter(Boolean)
            : typeof raw === "string" && raw.trim()
              ? [raw.trim()]
              : []
        ).filter((item) => !disabledSet.has(item));

        if (q.required && list.length === 0) {
          return NextResponse.json(
            { error: `Please select at least one option for "${q.title}".` },
            { status: 400 }
          );
        }
        if (list.length > 0) {
          sanitizedAnswers[q.id] = list;
        }
      } else {
        const val = typeof raw === "string" ? raw.trim() : Array.isArray(raw) ? raw.join(", ").trim() : "";
        if (q.required && !val) {
          return NextResponse.json(
            { error: `"${q.title}" is required.` },
            { status: 400 }
          );
        }
        if (val) {
          if (q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
            return NextResponse.json(
              { error: `Please enter a valid email for "${q.title}".` },
              { status: 400 }
            );
          }
          if (q.type === "url" && !/^https?:\/\/.+/i.test(val)) {
            return NextResponse.json(
              { error: `Please enter a valid URL starting with http:// or https:// for "${q.title}".` },
              { status: 400 }
            );
          }
          sanitizedAnswers[q.id] = val;

          if (
            !detectedName &&
            (q.mapToContributorField === "name" ||
              q.title.toLowerCase().includes("name"))
          ) {
            detectedName = val;
          }
        }
      }
    }

    const responseId = `resp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const submittedAt = Date.now();

    const responsePayload: ContributorFormResponse = {
      id: responseId,
      formId: form.id,
      slug: form.slug,
      submittedAt,
      status: "pending",
      emailVerified,
      ...(submitterEmail ? { submitterEmail } : {}),
      ...(detectedName ? { submitterName: detectedName } : {}),
      answers: sanitizedAnswers,
    };

    await rtdbPut(
      `contributorFormResponses/${form.id}/${responseId}`,
      stripUndefined(responsePayload)
    );

    await rtdbIncrement(`contributorForms/${form.id}/responseCount`, 1);

    return NextResponse.json({
      ok: true,
      responseId,
      confirmationMessage:
        form.confirmationMessage || "Thank you! Your response has been submitted.",
    });
  } catch (error) {
    console.error("POST /api/contributor-forms/[slug] error:", error);
    return NextResponse.json(
      { error: "Failed to submit form response." },
      { status: 500 }
    );
  }
}
