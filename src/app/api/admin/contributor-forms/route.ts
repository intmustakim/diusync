import { NextResponse } from "next/server";
import { rtdbDelete, rtdbGet, rtdbPatch, rtdbPut } from "@/lib/server-admin";
import { verifyAdminRequest } from "@/lib/server-auth";
import {
  extractContributorFromResponse,
  generateFormSlug,
  isValidFormSlug,
  normalizeFormSlug,
} from "@/lib/contributor-forms";
import type {
  Contributor,
  ContributorForm,
  ContributorFormResponse,
  ContributorFormStatus,
  FormResponseStatus,
} from "@/lib/types";

export const dynamic = "force-dynamic";

function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function getUniqueSlug(
  desiredRaw: string | undefined,
  existingForms: Record<string, ContributorForm> | null,
  excludeFormId?: string
): string {
  const taken = new Set<string>();
  if (existingForms && typeof existingForms === "object") {
    for (const [id, item] of Object.entries(existingForms)) {
      if (id === excludeFormId) continue;
      if (item?.slug) taken.add(normalizeFormSlug(item.slug));
    }
  }

  const desired = desiredRaw ? normalizeFormSlug(desiredRaw) : "";
  if (desired && isValidFormSlug(desired) && !taken.has(desired)) {
    return desired;
  }

  for (let i = 0; i < 40; i++) {
    const candidate = generateFormSlug(8);
    if (!taken.has(candidate)) return candidate;
  }
  return generateFormSlug(8);
}

export async function GET(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const url = new URL(request.url);
    const formId = url.searchParams.get("formId")?.trim() || "";

    const [formsRaw, responsesRaw] = await Promise.all([
      rtdbGet("contributorForms") as Promise<Record<string, ContributorForm> | null>,
      formId
        ? (rtdbGet(`contributorFormResponses/${formId}`) as Promise<Record<string, ContributorFormResponse> | null>)
        : (rtdbGet("contributorFormResponses") as Promise<
            Record<string, Record<string, ContributorFormResponse>> | null
          >),
    ]);

    const responsesByForm: Record<string, ContributorFormResponse[]> = {};
    if (formId) {
      const map = responsesRaw as Record<string, ContributorFormResponse> | null;
      const list = map
        ? Object.entries(map)
            .filter(([, val]) => Boolean(val && typeof val === "object"))
            .map(([id, val]) => ({ ...val, id: val.id || id }))
            .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0))
        : [];
      responsesByForm[formId] = list;
    } else if (responsesRaw && typeof responsesRaw === "object") {
      for (const [fId, map] of Object.entries(
        responsesRaw as Record<string, Record<string, ContributorFormResponse>>
      )) {
        if (!map || typeof map !== "object") continue;
        responsesByForm[fId] = Object.entries(map)
          .filter(([, val]) => Boolean(val && typeof val === "object"))
          .map(([id, val]) => ({ ...val, id: val.id || id }))
          .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0));
      }
    }

    const forms: ContributorForm[] = formsRaw && typeof formsRaw === "object"
      ? Object.entries(formsRaw)
          .filter(([, val]) => Boolean(val && typeof val === "object"))
          .map(([id, val]) => {
            const actualCount = responsesByForm[id]?.length;
            return {
              ...val,
              id: val.id || id,
              questions: Array.isArray(val.questions) ? val.questions : [],
              responseCount:
                actualCount !== undefined ? actualCount : Number(val.responseCount || 0),
            };
          })
          .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))
      : [];

    return NextResponse.json({
      forms,
      responsesByForm,
    });
  } catch (error) {
    console.error("GET /api/admin/contributor-forms error:", error);
    return NextResponse.json(
      { error: "Failed to load contributor forms." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = (await request.json().catch(() => null)) as Partial<ContributorForm> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid form payload." }, { status: 400 });
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json({ error: "Form title is required." }, { status: 400 });
    }

    const existingForms = (await rtdbGet("contributorForms")) as Record<
      string,
      ContributorForm
    > | null;

    const now = Date.now();
    const isUpdate = Boolean(body.id && existingForms?.[body.id]);
    const id = isUpdate
      ? (body.id as string)
      : `form_${now}_${Math.random().toString(36).slice(2, 6)}`;

    const existing = isUpdate ? existingForms?.[id] : undefined;
    const slug = getUniqueSlug(body.slug, existingForms, isUpdate ? id : undefined);

    const existingResponses = isUpdate
      ? ((await rtdbGet(`contributorFormResponses/${id}`)) as Record<
          string,
          ContributorFormResponse
        > | null)
      : null;

    const actualCount = existingResponses
      ? Object.keys(existingResponses).length
      : Number(existing?.responseCount ?? body.responseCount ?? 0);

    const status: ContributorFormStatus =
      body.status === "closed" || body.status === "draft" ? body.status : "active";

    const cleanForm: ContributorForm = stripUndefined({
      id,
      slug,
      title,
      description: typeof body.description === "string" ? body.description.trim() : "",
      badgeLabel:
        typeof body.badgeLabel === "string" && body.badgeLabel.trim()
          ? body.badgeLabel.trim()
          : "DIUSync Form",
      status,
      closedMessage:
        typeof body.closedMessage === "string" && body.closedMessage.trim()
          ? body.closedMessage.trim()
          : "This form is currently closed and not accepting new responses.",
      confirmationMessage:
        typeof body.confirmationMessage === "string" && body.confirmationMessage.trim()
          ? body.confirmationMessage.trim()
          : "Thank you! Your response has been recorded.",
      collectEmail: Boolean(body.collectEmail),
      verifyEmailOtp: Boolean(body.collectEmail && body.verifyEmailOtp),
      limitOneResponse: Boolean(body.limitOneResponse),
      showProgressBar: body.showProgressBar !== false,
      responseCount: actualCount,
      questions: Array.isArray(body.questions) ? body.questions : [],
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });

    await rtdbPut(`contributorForms/${id}`, cleanForm);

    return NextResponse.json({ ok: true, form: cleanForm });
  } catch (error) {
    console.error("POST /api/admin/contributor-forms error:", error);
    return NextResponse.json(
      { error: "Failed to save contributor form." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = (await request.json().catch(() => null)) as {
      action?: "form_status" | "moderate_response" | "promote_response";
      formId?: string;
      status?: ContributorFormStatus | FormResponseStatus;
      responseId?: string;
      adminNote?: string;
      contributorOverrides?: Partial<Contributor>;
    } | null;

    if (!body || !body.formId) {
      return NextResponse.json({ error: "Missing formId." }, { status: 400 });
    }

    if (body.action === "form_status") {
      const nextStatus: ContributorFormStatus =
        body.status === "closed" || body.status === "draft" ? body.status : "active";
      await rtdbPatch(`contributorForms/${body.formId}`, {
        status: nextStatus,
        updatedAt: Date.now(),
      });
      return NextResponse.json({ ok: true, status: nextStatus });
    }

    if (!body.responseId) {
      return NextResponse.json({ error: "Missing responseId." }, { status: 400 });
    }

    if (body.action === "moderate_response") {
      const nextStatus: FormResponseStatus =
        body.status === "reviewed" ||
        body.status === "approved" ||
        body.status === "rejected"
          ? body.status
          : "pending";

      const patchData: Record<string, unknown> = { status: nextStatus };
      if (typeof body.adminNote === "string") {
        patchData.adminNote = body.adminNote.trim();
      }
      await rtdbPatch(
        `contributorFormResponses/${body.formId}/${body.responseId}`,
        patchData
      );
      return NextResponse.json({ ok: true, status: nextStatus });
    }

    if (body.action === "promote_response") {
      const [form, response] = await Promise.all([
        rtdbGet(`contributorForms/${body.formId}`) as Promise<ContributorForm | null>,
        rtdbGet(
          `contributorFormResponses/${body.formId}/${body.responseId}`
        ) as Promise<ContributorFormResponse | null>,
      ]);

      if (!form || !response) {
        return NextResponse.json(
          { error: "Form or response record not found." },
          { status: 404 }
        );
      }

      const extracted = extractContributorFromResponse(form, response);
      const overrides = body.contributorOverrides || {};
      const contributorId =
        response.promotedContributorId ||
        `contrib_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      const contributorPayload: Contributor = stripUndefined({
        id: contributorId,
        name: (overrides.name ?? extracted.name ?? "").trim() || "New Contributor",
        role: (overrides.role ?? extracted.role ?? "").trim() || "Contributor",
        department: (overrides.department ?? extracted.department ?? "").trim() || "SWE",
        batch: (overrides.batch ?? extracted.batch ?? "").trim(),
        designation: (overrides.designation ?? extracted.designation ?? "").trim(),
        description: (overrides.description ?? extracted.description ?? "").trim(),
        imageUrl: (overrides.imageUrl ?? extracted.imageUrl ?? "").trim(),
        githubUrl: (overrides.githubUrl ?? extracted.githubUrl ?? "").trim(),
        linkedinUrl: (overrides.linkedinUrl ?? extracted.linkedinUrl ?? "").trim(),
        portfolioUrl: (overrides.portfolioUrl ?? extracted.portfolioUrl ?? "").trim(),
        messageUrl: (overrides.messageUrl ?? extracted.messageUrl ?? "").trim(),
        isLead: Boolean(overrides.isLead),
        isAdvisor: Boolean(overrides.isAdvisor),
        active: overrides.active !== false,
      });

      await rtdbPut(`contributors/${contributorId}`, contributorPayload);
      await rtdbPatch(`contributorFormResponses/${body.formId}/${body.responseId}`, {
        status: "approved",
        promotedContributorId: contributorId,
      });

      return NextResponse.json({
        ok: true,
        contributor: contributorPayload,
        promotedContributorId: contributorId,
      });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (error) {
    console.error("PATCH /api/admin/contributor-forms error:", error);
    return NextResponse.json(
      { error: "Failed to update contributor form or response." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const url = new URL(request.url);
    const formId = url.searchParams.get("formId")?.trim() || "";
    const responseId = url.searchParams.get("responseId")?.trim() || "";

    if (!formId) {
      return NextResponse.json({ error: "Missing formId." }, { status: 400 });
    }

    if (responseId) {
      await rtdbDelete(`contributorFormResponses/${formId}/${responseId}`);
      const remaining = (await rtdbGet(`contributorFormResponses/${formId}`)) as Record<
        string,
        ContributorFormResponse
      > | null;
      const count = remaining ? Object.keys(remaining).length : 0;
      await rtdbPut(`contributorForms/${formId}/responseCount`, count);
      return NextResponse.json({ ok: true, responseCount: count });
    }

    await Promise.all([
      rtdbDelete(`contributorForms/${formId}`),
      rtdbDelete(`contributorFormResponses/${formId}`),
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/contributor-forms error:", error);
    return NextResponse.json(
      { error: "Failed to delete item." },
      { status: 500 }
    );
  }
}
