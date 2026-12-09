"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Inbox,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { auth } from "@/lib/firebase";
import {
  CONTRIBUTOR_FIELD_MAPPINGS,
  FORM_PRESET_TEMPLATES,
  FORM_QUESTION_TYPES,
  buildResponsesCsv,
  buildResponsesTable,
  buildResponsesTsv,
  createQuestionId,
  extractContributorFromResponse,
  formatAnswerValue,
  generateFormSlug,
  isValidFormSlug,
  normalizeFormSlug,
  type FormPresetTemplate,
} from "@/lib/contributor-forms";
import type {
  ContributorForm,
  ContributorFormFieldMap,
  ContributorFormQuestion,
  ContributorFormResponse,
  ContributorFormStatus,
  FormQuestionType,
  FormResponseStatus,
} from "@/lib/types";
import "./admin-forms-tc.css";

interface ContributorFormsPanelProps {
  onContributorCreated?: () => void;
}

type PanelView = "list" | "builder" | "responses";
type ResponseSubTab = "responses" | "summary";

async function adminFetch(input: string, init?: RequestInit): Promise<Response> {
  const token = await auth.currentUser?.getIdToken();
  const headers = new Headers(init?.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(input, { ...init, headers });
}

export function ContributorFormsPanel({
  onContributorCreated,
}: ContributorFormsPanelProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [forms, setForms] = useState<ContributorForm[]>([]);
  const [responsesByForm, setResponsesByForm] = useState<
    Record<string, ContributorFormResponse[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [view, setView] = useState<PanelView>("list");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Builder state
  const [draftForm, setDraftForm] = useState<ContributorForm | null>(null);
  const [builderNewType, setBuilderNewType] =
    useState<FormQuestionType>("short_text");

  // Responses & moderation state
  const [activeFormId, setActiveFormId] = useState<string | null>(null);
  const [respTab, setRespTab] = useState<ResponseSubTab>("responses");
  const [respSearch, setRespSearch] = useState("");
  const [respStatusFilter, setRespStatusFilter] = useState<
    "all" | FormResponseStatus
  >("all");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  // Promote modal state
  const [promoteTarget, setPromoteTarget] = useState<{
    form: ContributorForm;
    response: ContributorFormResponse;
    name: string;
    role: string;
    department: string;
    batch: string;
    designation: string;
    description: string;
    imageUrl: string;
    githubUrl: string;
    linkedinUrl: string;
    portfolioUrl: string;
    messageUrl: string;
    tier: "contributor" | "lead" | "advisor";
  } | null>(null);
  const [promoting, setPromoting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/api/admin/contributor-forms", {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => null)) as {
        forms?: ContributorForm[];
        responsesByForm?: Record<string, ContributorFormResponse[]>;
        error?: string;
      } | null;

      if (!res.ok || !json) {
        toast.error(json?.error || "Failed to load contributor forms.");
        return;
      }
      setForms(json.forms || []);
      setResponsesByForm(json.responsesByForm || {});
    } catch {
      toast.error("Could not load forms from server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const getPublicUrl = (slug: string) => {
    if (typeof window === "undefined") return `/contributor/form/${slug}`;
    return `${window.location.origin}/contributor/form/${slug}`;
  };

  const handleCopyLink = async (slug: string) => {
    const url = getPublicUrl(slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      toast.success(`Copied ${url}`);
      setTimeout(() => setCopiedSlug(null), 1800);
    } catch {
      toast.error("Copy failed. Check clipboard permission.");
    }
  };

  const startFromTemplate = (preset: FormPresetTemplate) => {
    const built = preset.build();
    const now = Date.now();
    const freshForm: ContributorForm = {
      id: "",
      slug: generateFormSlug(8),
      createdAt: now,
      updatedAt: now,
      ...built,
    };
    setDraftForm(freshForm);
    setCreateModalOpen(false);
    setView("builder");
  };

  const goToAllForms = useCallback(() => {
    setView("list");
    if (pathname !== "/main/system/contributors/forms") {
      router.push("/main/system/contributors/forms");
    }
  }, [pathname, router]);

  const openBuilder = (form: ContributorForm) => {
    setDraftForm(JSON.parse(JSON.stringify(form)));
    setView("builder");
    const target = `/main/system/contributors/forms/${form.slug}`;
    if (pathname !== target) {
      router.push(target);
    }
  };

  const openResponses = (formId: string) => {
    setActiveFormId(formId);
    setRespTab("responses");
    setRespSearch("");
    setRespStatusFilter("all");
    setView("responses");
    const targetForm = forms.find((f) => f.id === formId);
    if (targetForm?.slug) {
      const target = `/main/system/contributors/form/${targetForm.slug}/response`;
      if (pathname !== target) {
        router.push(target);
      }
    }
  };

  // Sync view & active form with nested /main/system/contributors/forms/... & /form/.../response URLs
  useEffect(() => {
    if (loading || !pathname) return;

    const respMatch = pathname.match(
      /^\/main\/system\/contributors\/form\/([^/]+)\/response\/?$/i
    );
    if (respMatch) {
      const targetSlug = normalizeFormSlug(respMatch[1]);
      const found = forms.find((f) => normalizeFormSlug(f.slug || "") === targetSlug);
      if (found) {
        if (activeFormId !== found.id || view !== "responses") {
          setActiveFormId(found.id);
          setRespTab("responses");
          setRespSearch("");
          setRespStatusFilter("all");
          setView("responses");
        }
      }
      return;
    }

    const builderMatch = pathname.match(
      /^\/main\/system\/contributors\/forms\/([^/]+)\/?$/i
    );
    if (builderMatch) {
      const targetSlug = normalizeFormSlug(builderMatch[1]);
      const found = forms.find((f) => normalizeFormSlug(f.slug || "") === targetSlug);
      if (found) {
        if (draftForm?.id !== found.id || view !== "builder") {
          setDraftForm(JSON.parse(JSON.stringify(found)));
          setView("builder");
        }
      }
      return;
    }

    if (/^\/main\/system\/contributors\/forms\/?$/i.test(pathname)) {
      if (view !== "list" && !(view === "builder" && draftForm && !draftForm.id)) {
        setView("list");
      }
    }
  }, [pathname, forms, loading]);

  const handleDuplicateForm = async (source: ContributorForm) => {
    setSaving(true);
    try {
      const copyPayload: Partial<ContributorForm> = {
        ...JSON.parse(JSON.stringify(source)),
        id: undefined,
        slug: generateFormSlug(8),
        title: `${source.title} (Copy)`,
        status: "draft",
        responseCount: 0,
      };
      const res = await adminFetch("/api/admin/contributor-forms", {
        method: "POST",
        body: JSON.stringify(copyPayload),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        form?: ContributorForm;
        error?: string;
      } | null;

      if (!res.ok || !json?.ok || !json.form) {
        toast.error(json?.error || "Failed to duplicate form.");
        return;
      }
      toast.success("Form duplicated with a new 8-char slug!");
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteForm = async (form: ContributorForm) => {
    if (
      !window.confirm(
        `Delete "${form.title}" and all ${responsesByForm[form.id]?.length ?? form.responseCount ?? 0} response(s)? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      const res = await adminFetch(
        `/api/admin/contributor-forms?formId=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast.error("Failed to delete form.");
        return;
      }
      toast.success("Form deleted.");
      if (activeFormId === form.id) {
        setActiveFormId(null);
        goToAllForms();
      }
      await loadAll();
    } catch {
      toast.error("Error deleting form.");
    }
  };

  const handleToggleFormStatus = async (form: ContributorForm) => {
    const nextStatus: ContributorFormStatus =
      form.status === "active" ? "closed" : "active";
    try {
      const res = await adminFetch("/api/admin/contributor-forms", {
        method: "PATCH",
        body: JSON.stringify({
          action: "form_status",
          formId: form.id,
          status: nextStatus,
        }),
      });
      if (!res.ok) {
        toast.error("Could not change status.");
        return;
      }
      toast.success(
        nextStatus === "active"
          ? "Form is now accepting responses."
          : "Form closed."
      );
      await loadAll();
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleSaveDraftForm = async () => {
    if (!draftForm) return;
    if (!draftForm.title.trim()) {
      toast.error("Form title cannot be empty.");
      return;
    }
    const cleanSlug = normalizeFormSlug(draftForm.slug);
    if (!isValidFormSlug(cleanSlug)) {
      toast.error("Form slug must be exactly 8 letters/numbers (a-z, 0-9).");
      return;
    }

    setSaving(true);
    try {
      const res = await adminFetch("/api/admin/contributor-forms", {
        method: "POST",
        body: JSON.stringify({ ...draftForm, slug: cleanSlug }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        form?: ContributorForm;
        error?: string;
      } | null;

      if (!res.ok || !json?.ok || !json.form) {
        toast.error(json?.error || "Failed to save form.");
        return;
      }

      setDraftForm(json.form);
      toast.success(`Saved! Public URL: /contributor/form/${json.form.slug}`);
      const builderUrl = `/main/system/contributors/forms/${json.form.slug}`;
      if (pathname !== builderUrl) {
        router.replace(builderUrl);
      }
      await loadAll();
    } catch {
      toast.error("Error saving form.");
    } finally {
      setSaving(false);
    }
  };

  // Builder question operations
  const addQuestion = (type: FormQuestionType) => {
    if (!draftForm) return;
    const meta = FORM_QUESTION_TYPES.find((t) => t.type === type);
    const q: ContributorFormQuestion = {
      id: createQuestionId(),
      type,
      title:
        type === "section"
          ? "New Section Title"
          : meta
            ? `Untitled ${meta.label}`
            : "Untitled Question",
      required: false,
      ...(meta?.hasOptions ? { options: ["Option 1", "Option 2"], allowOther: false } : {}),
      ...(type === "linear_scale"
        ? {
            scaleMin: 1,
            scaleMax: 5,
            scaleMinLabel: "Low",
            scaleMaxLabel: "High",
          }
        : {}),
    };
    setDraftForm({
      ...draftForm,
      questions: [...(draftForm.questions || []), q],
    });
  };

  const updateQuestion = (
    idx: number,
    patch: Partial<ContributorFormQuestion>
  ) => {
    if (!draftForm) return;
    const next = [...(draftForm.questions || [])];
    const current = next[idx];
    if (!current) return;

    const merged: ContributorFormQuestion = { ...current, ...patch };
    if (patch.type && patch.type !== current.type) {
      const targetMeta = FORM_QUESTION_TYPES.find((t) => t.type === patch.type);
      if (targetMeta?.hasOptions && (!merged.options || merged.options.length === 0)) {
        merged.options = ["Option 1", "Option 2"];
      }
      if (patch.type === "linear_scale") {
        merged.scaleMin = merged.scaleMin ?? 1;
        merged.scaleMax = merged.scaleMax ?? 5;
      }
      if (patch.type === "section") {
        merged.required = false;
      }
    }
    next[idx] = merged;
    setDraftForm({ ...draftForm, questions: next });
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    if (!draftForm) return;
    const next = [...(draftForm.questions || [])];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= next.length) return;
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    setDraftForm({ ...draftForm, questions: next });
  };

  const duplicateQuestion = (idx: number) => {
    if (!draftForm) return;
    const next = [...(draftForm.questions || [])];
    const copy: ContributorFormQuestion = {
      ...JSON.parse(JSON.stringify(next[idx])),
      id: createQuestionId(),
    };
    next.splice(idx + 1, 0, copy);
    setDraftForm({ ...draftForm, questions: next });
  };

  const deleteQuestion = (idx: number) => {
    if (!draftForm) return;
    const next = [...(draftForm.questions || [])];
    next.splice(idx, 1);
    setDraftForm({ ...draftForm, questions: next });
  };

  // Response moderation actions
  const handleModerateResponse = async (
    formId: string,
    responseId: string,
    status: FormResponseStatus,
    adminNote?: string
  ) => {
    setModeratingId(responseId);
    try {
      const res = await adminFetch("/api/admin/contributor-forms", {
        method: "PATCH",
        body: JSON.stringify({
          action: "moderate_response",
          formId,
          responseId,
          status,
          ...(adminNote !== undefined ? { adminNote } : {}),
        }),
      });
      if (!res.ok) {
        toast.error("Could not update response status.");
        return;
      }
      toast.success(`Response marked as ${status}.`);
      await loadAll();
    } finally {
      setModeratingId(null);
    }
  };

  const handleDeleteResponse = async (formId: string, responseId: string) => {
    if (!window.confirm("Delete this response permanently?")) return;
    setModeratingId(responseId);
    try {
      const res = await adminFetch(
        `/api/admin/contributor-forms?formId=${encodeURIComponent(formId)}&responseId=${encodeURIComponent(responseId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast.error("Failed to delete response.");
        return;
      }
      toast.success("Response deleted.");
      await loadAll();
    } finally {
      setModeratingId(null);
    }
  };

  const openPromoteModal = (
    form: ContributorForm,
    response: ContributorFormResponse
  ) => {
    const ext = extractContributorFromResponse(form, response);
    setPromoteTarget({
      form,
      response,
      name: ext.name || "",
      role: ext.role || "Contributor",
      department: ext.department || "SWE",
      batch: ext.batch || "",
      designation: ext.designation || "",
      description: ext.description || "",
      imageUrl: ext.imageUrl || "",
      githubUrl: ext.githubUrl || "",
      linkedinUrl: ext.linkedinUrl || "",
      portfolioUrl: ext.portfolioUrl || "",
      messageUrl: ext.messageUrl || "",
      tier: "contributor",
    });
  };

  const handleConfirmPromote = async () => {
    if (!promoteTarget) return;
    if (!promoteTarget.name.trim()) {
      toast.error("Contributor name is required.");
      return;
    }

    setPromoting(true);
    try {
      const res = await adminFetch("/api/admin/contributor-forms", {
        method: "PATCH",
        body: JSON.stringify({
          action: "promote_response",
          formId: promoteTarget.form.id,
          responseId: promoteTarget.response.id,
          contributorOverrides: {
            name: promoteTarget.name,
            role: promoteTarget.role,
            department: promoteTarget.department,
            batch: promoteTarget.batch,
            designation: promoteTarget.designation,
            description: promoteTarget.description,
            imageUrl: promoteTarget.imageUrl,
            githubUrl: promoteTarget.githubUrl,
            linkedinUrl: promoteTarget.linkedinUrl,
            portfolioUrl: promoteTarget.portfolioUrl,
            messageUrl: promoteTarget.messageUrl,
            isLead: promoteTarget.tier === "lead",
            isAdvisor: promoteTarget.tier === "advisor",
            active: true,
          },
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !json?.ok) {
        toast.error(json?.error || "Failed to promote applicant.");
        return;
      }

      toast.success(`${promoteTarget.name} added to Contributors Directory!`);
      setPromoteTarget(null);
      onContributorCreated?.();
      await loadAll();
    } finally {
      setPromoting(false);
    }
  };

  const handleExportCsv = (
    form: ContributorForm,
    responses: ContributorFormResponse[]
  ) => {
    const csv = buildResponsesCsv(form, responses);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `diusync-form-${form.slug}-responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${responses.length} response(s) to CSV.`);
  };

  const handleExportSheet = async (
    form: ContributorForm,
    responses: ContributorFormResponse[]
  ) => {
    if (responses.length === 0) return;
    try {
      const XLSX = await import("xlsx");
      const { headers, rows } = buildResponsesTable(form, responses);
      const aoa = [headers, ...rows];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws["!cols"] = headers.map((h, colIdx) => {
        let maxLen = h.length;
        for (const r of rows) {
          const len = (r[colIdx] || "").length;
          if (len > maxLen) maxLen = len;
        }
        return { wch: Math.min(Math.max(maxLen + 3, 14), 48) };
      });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Responses");
      XLSX.writeFile(wb, `diusync-form-${form.slug}-responses.xlsx`);
      toast.success(
        `Downloaded Google Sheet (.xlsx) with ${responses.length} response(s).`
      );
    } catch {
      toast.error("Failed to generate spreadsheet file.");
    }
  };

  const handleOpenGoogleSheets = async (
    form: ContributorForm,
    responses: ContributorFormResponse[]
  ) => {
    if (responses.length === 0) return;
    const tsv = buildResponsesTsv(form, responses);
    try {
      await navigator.clipboard.writeText(tsv);
      window.open("https://sheets.new", "_blank", "noopener,noreferrer");
      toast.success(
        "Copied table to clipboard! Press Ctrl+V in the new Google Sheet."
      );
    } catch {
      await handleExportSheet(form, responses);
    }
  };

  // KPI metrics
  const kpiStats = useMemo(() => {
    let totalResponses = 0;
    let pendingResponses = 0;
    let activeForms = 0;
    for (const f of forms) {
      if (f.status === "active") activeForms++;
      const list = responsesByForm[f.id] || [];
      totalResponses += list.length || Number(f.responseCount || 0);
      pendingResponses += list.filter(
        (r) => !r.status || r.status === "pending"
      ).length;
    }
    return {
      totalForms: forms.length,
      activeForms,
      totalResponses,
      pendingResponses,
    };
  }, [forms, responsesByForm]);

  const activeForm = useMemo(
    () => forms.find((f) => f.id === activeFormId) || null,
    [forms, activeFormId]
  );

  const activeResponses = useMemo(
    () => (activeForm ? responsesByForm[activeForm.id] || [] : []),
    [activeForm, responsesByForm]
  );

  const filteredResponses = useMemo(() => {
    const q = respSearch.trim().toLowerCase();
    return activeResponses.filter((r) => {
      const status = r.status || "pending";
      if (respStatusFilter !== "all" && status !== respStatusFilter) {
        return false;
      }
      if (!q) return true;
      if ((r.submitterName || "").toLowerCase().includes(q)) return true;
      if ((r.submitterEmail || "").toLowerCase().includes(q)) return true;
      if ((r.adminNote || "").toLowerCase().includes(q)) return true;
      return Object.values(r.answers || {}).some((val) =>
        formatAnswerValue(val).toLowerCase().includes(q)
      );
    });
  }, [activeResponses, respSearch, respStatusFilter]);

  if (loading && forms.length === 0) {
    return (
      <div className="diu-card p-12 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--mut)]" />
        <p className="mt-2 text-sm text-[var(--mut)]">
          Loading Contributor Forms & Submissions...
        </p>
      </div>
    );
  }

  // ==================== BUILDER VIEW ====================
  if (view === "builder" && draftForm) {
    const activeFieldCount = (draftForm.questions || []).filter(
      (x) => x.enabled !== false && x.type !== "section"
    ).length;
    const totalFieldCount = (draftForm.questions || []).filter(
      (x) => x.type !== "section"
    ).length;

    return (
      <div className="tc-wrap">
        {/* Top Back & Quick Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goToAllForms}
              className="tc-b"
            >
              <ArrowLeft /> All Forms
            </button>
            <div>
              <h2 className="text-sm font-bold leading-tight">
                {draftForm.title || "Untitled Form"}
              </h2>
              <p className="text-[11px] font-mono text-[var(--mut)]">
                /contributor/form/{normalizeFormSlug(draftForm.slug) || "--------"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="tc-sw">
              <select
                value={draftForm.status}
                onChange={(e) =>
                  setDraftForm({
                    ...draftForm,
                    status: e.target.value as ContributorFormStatus,
                  })
                }
                className="tc-sl"
                style={{ height: "46px", width: "auto", minWidth: "175px", fontSize: "13.5px" }}
              >
                <option value="active">Active (Accepting)</option>
                <option value="closed">Closed</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
              <ChevronDown />
            </div>

            {draftForm.id && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopyLink(draftForm.slug)}
                  className="tc-b"
                >
                  {copiedSlug === draftForm.slug ? <Check /> : <Copy />}
                  Copy Link
                </button>
                <a
                  href={`/contributor/form/${draftForm.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="tc-b"
                >
                  <ExternalLink /> Live Form
                </a>
              </>
            )}

            <button
              type="button"
              onClick={handleSaveDraftForm}
              disabled={saving}
              className="tc-b p"
            >
              {saving ? <Loader2 className="animate-spin" /> : <Save />}
              Save Form
            </button>
          </div>
        </div>

        {/* Form Header, Slug & Behavior Settings (.tc-st) */}
        <div className="tc-st">
          <div className="tc-sb">
            <div className="tc-sh">
              <div>
                <h2>Form header, slug &amp; behavior settings</h2>
                <p>
                  Customize branding, 8-character URL code, OTP verification, and submission notices.
                </p>
              </div>
              <span className="tc-url">
                /contributor/form/{normalizeFormSlug(draftForm.slug) || "--------"}
              </span>
            </div>

            <div className="tc-g">
              <div className="tc-f full">
                <label className="l" htmlFor="tc-st-title">
                  Form Title *
                </label>
                <input
                  id="tc-st-title"
                  type="text"
                  className="tc-in"
                  value={draftForm.title}
                  onChange={(e) =>
                    setDraftForm({ ...draftForm, title: e.target.value })
                  }
                  placeholder="e.g. DIUSync is Recruiting! | Join Our Contributor Team"
                />
              </div>

              <div className="tc-f full">
                <label className="l" htmlFor="tc-st-desc">
                  Description / Instructions
                </label>
                <textarea
                  id="tc-st-desc"
                  className="tc-ta"
                  value={draftForm.description}
                  onChange={(e) =>
                    setDraftForm({ ...draftForm, description: e.target.value })
                  }
                  placeholder="Explain what this form collects and who should submit..."
                />
              </div>

              <div className="tc-f">
                <label className="l" htmlFor="tc-st-slug">
                  8-Character Random Slug (a-z, 0-9)
                </label>
                <div className="tc-sg">
                  <input
                    id="tc-st-slug"
                    type="text"
                    maxLength={8}
                    className="tc-in"
                    value={draftForm.slug}
                    onChange={(e) =>
                      setDraftForm({
                        ...draftForm,
                        slug: normalizeFormSlug(e.target.value),
                      })
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftForm({
                        ...draftForm,
                        slug: generateFormSlug(8),
                      })
                    }
                    className="tc-b"
                    title="Generate new random 8-character slug"
                  >
                    <RefreshCw /> Randomize
                  </button>
                </div>
              </div>

              <div className="tc-f">
                <label className="l" htmlFor="tc-st-badge">
                  Eyebrow Badge Text
                </label>
                <input
                  id="tc-st-badge"
                  type="text"
                  className="tc-in"
                  value={draftForm.badgeLabel || ""}
                  onChange={(e) =>
                    setDraftForm({ ...draftForm, badgeLabel: e.target.value })
                  }
                  placeholder="DIUSync Recruitment"
                />
              </div>

              <div className="tc-f">
                <label className="l" htmlFor="tc-st-confirm">
                  Post-Submit Confirmation Message
                </label>
                <input
                  id="tc-st-confirm"
                  type="text"
                  className="tc-in"
                  value={draftForm.confirmationMessage}
                  onChange={(e) =>
                    setDraftForm({
                      ...draftForm,
                      confirmationMessage: e.target.value,
                    })
                  }
                />
              </div>

              <div className="tc-f">
                <label className="l" htmlFor="tc-st-closed">
                  Closed Form Notice
                </label>
                <input
                  id="tc-st-closed"
                  type="text"
                  className="tc-in"
                  value={draftForm.closedMessage}
                  onChange={(e) =>
                    setDraftForm({ ...draftForm, closedMessage: e.target.value })
                  }
                />
              </div>
            </div>

            {/* 4 Checkboxes (.tc-tg) */}
            <div className="tc-tg">
              <label className={`tc-ck ${draftForm.collectEmail ? "on" : ""}`}>
                <input
                  type="checkbox"
                  checked={Boolean(draftForm.collectEmail)}
                  onChange={(e) =>
                    setDraftForm({
                      ...draftForm,
                      collectEmail: e.target.checked,
                      verifyEmailOtp: e.target.checked
                        ? draftForm.verifyEmailOtp ?? true
                        : false,
                    })
                  }
                />
                <i>
                  <Check className="i" />
                </i>
                <span>Collect Email (Required)</span>
              </label>

              <label
                className={`tc-ck ${
                  draftForm.collectEmail && draftForm.verifyEmailOtp ? "on" : ""
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!draftForm.collectEmail}
                  checked={Boolean(draftForm.collectEmail && draftForm.verifyEmailOtp)}
                  onChange={(e) =>
                    setDraftForm({
                      ...draftForm,
                      verifyEmailOtp: e.target.checked,
                    })
                  }
                />
                <i>
                  <Check className="i" />
                </i>
                <span>Verify Email (6-Char OTP)</span>
              </label>

              <label className={`tc-ck ${draftForm.showProgressBar ? "on" : ""}`}>
                <input
                  type="checkbox"
                  checked={draftForm.showProgressBar}
                  onChange={(e) =>
                    setDraftForm({
                      ...draftForm,
                      showProgressBar: e.target.checked,
                    })
                  }
                />
                <i>
                  <Check className="i" />
                </i>
                <span>Show Progress Bar</span>
              </label>

              <label className={`tc-ck ${draftForm.limitOneResponse ? "on" : ""}`}>
                <input
                  type="checkbox"
                  checked={draftForm.limitOneResponse}
                  onChange={(e) =>
                    setDraftForm({
                      ...draftForm,
                      limitOneResponse: e.target.checked,
                    })
                  }
                />
                <i>
                  <Check className="i" />
                </i>
                <span>1 Submit / Browser</span>
              </label>
            </div>
          </div>
        </div>

        {/* Fields Header (.tc-fh) */}
        <div className="tc-fh">
          <span>
            <b>Form fields &amp; sections</b> — toggle individual fields or row options ON/OFF
            anytime without deleting them.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span>
              Active: <b>{activeFieldCount} / {totalFieldCount}</b>
            </span>
            <button
              type="button"
              onClick={() => {
                const updated = (draftForm.questions || []).map((q) => ({
                  ...q,
                  enabled: true,
                }));
                setDraftForm({ ...draftForm, questions: updated });
                toast.success("All form fields enabled.");
              }}
              className="tc-b"
              style={{ height: "34px", padding: "0 12px", fontSize: "12px", borderRadius: "10px" }}
            >
              <Eye /> Enable All
            </button>
            <button
              type="button"
              onClick={() => {
                const templateForm = FORM_PRESET_TEMPLATES[0].build();
                const existing = [...(draftForm.questions || [])];
                const existingIds = new Set(existing.map((q) => q.id));
                let addedCount = 0;
                for (const tq of templateForm.questions) {
                  if (!existingIds.has(tq.id)) {
                    existing.push(JSON.parse(JSON.stringify(tq)));
                    addedCount++;
                  } else if (tq.id === "q_role") {
                    const idx = existing.findIndex((x) => x.id === "q_role");
                    if (idx >= 0) {
                      const mergedOpts = Array.from(
                        new Set([
                          ...(tq.options || []),
                          ...(existing[idx].options || []),
                        ])
                      );
                      existing[idx] = { ...existing[idx], options: mergedOpts };
                    }
                  }
                }
                setDraftForm({ ...draftForm, questions: existing });
                toast.success(
                  addedCount > 0
                    ? `Added ${addedCount} missing DIUSync recruitment field(s) & synced roles!`
                    : "Synced DIUSync recruitment roles onto existing fields!"
                );
              }}
              className="tc-b"
              style={{ height: "34px", padding: "0 12px", fontSize: "12px", borderRadius: "10px" }}
              title="Sync DIUSync Core + Creative roles and contact/social fields into this form"
            >
              <Sparkles /> Sync Roles &amp; Socials
            </button>
          </div>
        </div>

        {/* Field Cards (.tc-fd) */}
        <div>
          {(draftForm.questions || []).map((q, idx) => {
            const typeMeta = FORM_QUESTION_TYPES.find((t) => t.type === q.type);
            const hasOptions = Boolean(typeMeta?.hasOptions);
            const isSection = q.type === "section";
            const isEnabled = q.enabled !== false;
            const fieldNumber = isSection
              ? "SEC"
              : String(
                  (draftForm.questions || [])
                    .slice(0, idx + 1)
                    .filter((x) => x.type !== "section").length
                ).padStart(2, "0");

            return (
              <div
                key={q.id}
                className={`tc-fd ${isSection ? "sec" : ""} ${!isEnabled ? "off" : ""}`}
              >
                <div className="tc-r1">
                  <span className="tc-nb">{fieldNumber}</span>

                  <div className="tc-sw">
                    <select
                      value={q.type}
                      onChange={(e) =>
                        updateQuestion(idx, {
                          type: e.target.value as FormQuestionType,
                        })
                      }
                      className="tc-sl tc-ty"
                      aria-label="Field type"
                    >
                      {FORM_QUESTION_TYPES.map((opt) => (
                        <option key={opt.type} value={opt.type}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown />
                  </div>

                  <button
                    type="button"
                    onClick={() => updateQuestion(idx, { enabled: !isEnabled })}
                    className="tc-on"
                    aria-pressed={isEnabled}
                  >
                    {isEnabled ? "ON" : "OFF"}
                  </button>

                  <div className="tc-tl">
                    <button
                      type="button"
                      onClick={() => moveQuestion(idx, -1)}
                      disabled={idx === 0}
                      className="tc-ib"
                      title="Move Up"
                      aria-label="Move up"
                    >
                      <ArrowUp className="i" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveQuestion(idx, 1)}
                      disabled={idx === draftForm.questions.length - 1}
                      className="tc-ib"
                      title="Move Down"
                      aria-label="Move down"
                    >
                      <ArrowDown className="i" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateQuestion(idx)}
                      className="tc-ib"
                      title="Duplicate"
                      aria-label="Duplicate"
                    >
                      <Copy className="i" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteQuestion(idx)}
                      className="tc-ib d"
                      title="Delete"
                      aria-label="Delete"
                    >
                      <Trash2 className="i" />
                    </button>
                  </div>
                </div>

                <div className="tc-r2">
                  <input
                    type="text"
                    value={q.title}
                    onChange={(e) =>
                      updateQuestion(idx, { title: e.target.value })
                    }
                    placeholder={isSection ? "Section title" : "Question title"}
                    className="tc-in tc-ti"
                  />
                  <input
                    type="text"
                    value={q.description || ""}
                    onChange={(e) =>
                      updateQuestion(idx, { description: e.target.value })
                    }
                    placeholder="Optional helper text / instructions…"
                    className="tc-in"
                  />
                </div>

                {!isSection && (
                  <div className="tc-r3">
                    <label className="tc-rq">
                      <input
                        type="checkbox"
                        checked={Boolean(q.required)}
                        onChange={(e) =>
                          updateQuestion(idx, { required: e.target.checked })
                        }
                      />
                      <i>
                        <Check className="i" />
                      </i>
                      <span>Required field</span>
                    </label>

                    <div className="tc-sw">
                      <select
                        value={q.mapToContributorField || ""}
                        onChange={(e) =>
                          updateQuestion(idx, {
                            mapToContributorField: e.target
                              .value as ContributorFormFieldMap,
                          })
                        }
                        className="tc-sl"
                        aria-label="Profile mapping"
                      >
                        {CONTRIBUTOR_FIELD_MAPPINGS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown />
                    </div>

                    {q.type === "linear_scale" ? (
                      <span />
                    ) : (
                      <input
                        type="text"
                        value={q.placeholder || ""}
                        onChange={(e) =>
                          updateQuestion(idx, { placeholder: e.target.value })
                        }
                        placeholder="Placeholder text"
                        className="tc-in"
                      />
                    )}
                  </div>
                )}

                {hasOptions && (
                  <div className="tc-op">
                    <div className="tc-oh">
                      <span>Answer options</span>
                      {(q.type === "multiple_choice" ||
                        q.type === "checkboxes") && (
                        <label>
                          <input
                            type="checkbox"
                            checked={Boolean(q.allowOther)}
                            onChange={(e) =>
                              updateQuestion(idx, {
                                allowOther: e.target.checked,
                              })
                            }
                          />
                          Include &ldquo;Other&rdquo; option
                        </label>
                      )}
                    </div>

                    {(q.options || []).map((opt, optIdx) => {
                      const optDisabled = (q.disabledOptions || []).includes(opt);
                      return (
                        <div key={optIdx} className="tc-o">
                          <span>{optIdx + 1}.</span>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const prevVal = (q.options || [])[optIdx];
                              const nextVal = e.target.value;
                              const nextOpts = [...(q.options || [])];
                              nextOpts[optIdx] = nextVal;
                              const nextDisabled = (q.disabledOptions || []).map(
                                (d) => (d === prevVal ? nextVal : d)
                              );
                              updateQuestion(idx, {
                                options: nextOpts,
                                disabledOptions: nextDisabled,
                              });
                            }}
                            className={`tc-in ${
                              optDisabled ? "opacity-50 line-through" : ""
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const currentDisabled = q.disabledOptions || [];
                              const nextDisabled = optDisabled
                                ? currentDisabled.filter((d) => d !== opt)
                                : [...currentDisabled, opt];
                              updateQuestion(idx, {
                                disabledOptions: nextDisabled,
                              });
                            }}
                            className="tc-on"
                            aria-pressed={!optDisabled}
                          >
                            {optDisabled ? "OFF" : "ON"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextOpts = (q.options || []).filter(
                                (_, i) => i !== optIdx
                              );
                              const nextDisabled = (
                                q.disabledOptions || []
                              ).filter((d) => d !== opt);
                              updateQuestion(idx, {
                                options: nextOpts,
                                disabledOptions: nextDisabled,
                              });
                            }}
                            className="tc-ib d"
                            title="Remove option"
                          >
                            <X className="i" />
                          </button>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() =>
                        updateQuestion(idx, {
                          options: [
                            ...(q.options || []),
                            `Option ${(q.options?.length || 0) + 1}`,
                          ],
                        })
                      }
                      className="tc-ao"
                    >
                      <Plus className="i" /> Add option
                    </button>
                  </div>
                )}

                {q.type === "linear_scale" && (
                  <div className="tc-sc">
                    <div className="tc-f">
                      <label className="l">Min value</label>
                      <div className="tc-sw">
                        <select
                          value={q.scaleMin ?? 1}
                          onChange={(e) =>
                            updateQuestion(idx, {
                              scaleMin: Number(e.target.value),
                            })
                          }
                          className="tc-sl"
                        >
                          <option value={0}>0</option>
                          <option value={1}>1</option>
                        </select>
                        <ChevronDown />
                      </div>
                    </div>
                    <div className="tc-f">
                      <label className="l">Max value</label>
                      <div className="tc-sw">
                        <select
                          value={q.scaleMax ?? 5}
                          onChange={(e) =>
                            updateQuestion(idx, {
                              scaleMax: Number(e.target.value),
                            })
                          }
                          className="tc-sl"
                        >
                          {[3, 4, 5, 6, 7, 8, 9, 10].map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                        <ChevronDown />
                      </div>
                    </div>
                    <div className="tc-f">
                      <label className="l">Low label</label>
                      <input
                        type="text"
                        value={q.scaleMinLabel || ""}
                        onChange={(e) =>
                          updateQuestion(idx, { scaleMinLabel: e.target.value })
                        }
                        placeholder="e.g. Casual"
                        className="tc-in"
                      />
                    </div>
                    <div className="tc-f">
                      <label className="l">High label</label>
                      <input
                        type="text"
                        value={q.scaleMaxLabel || ""}
                        onChange={(e) =>
                          updateQuestion(idx, { scaleMaxLabel: e.target.value })
                        }
                        placeholder="e.g. Very Active"
                        className="tc-in"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Field Bar (.tc-ad) */}
        <div className="tc-ad">
          <div className="tc-sw">
            <select
              value={builderNewType}
              onChange={(e) =>
                setBuilderNewType(e.target.value as FormQuestionType)
              }
              className="tc-sl"
            >
              {FORM_QUESTION_TYPES.map((t) => (
                <option key={t.type} value={t.type}>
                  {t.label} — {t.hint}
                </option>
              ))}
            </select>
            <ChevronDown />
          </div>
          <button
            type="button"
            onClick={() => addQuestion(builderNewType)}
            className="tc-b"
          >
            <Plus /> Add field
          </button>
          <button
            type="button"
            onClick={() => addQuestion("section")}
            className="tc-b"
          >
            <Plus /> Add section header
          </button>
        </div>

        {/* Sticky Bottom Save Bar (.tc-sv) matching reference */}
        <div className="tc-sv">
          <div className="nm">
            {draftForm.title || "Untitled Form"}
            <small>/contributor/form/{normalizeFormSlug(draftForm.slug) || "--------"}</small>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraftForm({
                ...draftForm,
                status: draftForm.status === "active" ? "closed" : "active",
              })
            }
            className={`tc-st2 ${draftForm.status === "active" ? "" : "cl"}`}
            aria-pressed={draftForm.status === "active"}
          >
            <i />
            {draftForm.status === "active" ? "Active (accepting)" : "Closed"}
          </button>
          {draftForm.id && (
            <>
              <button
                type="button"
                onClick={() => handleCopyLink(draftForm.slug)}
                className="tc-b"
              >
                {copiedSlug === draftForm.slug ? <Check /> : <Copy />}
                Copy link
              </button>
              <a
                href={`/contributor/form/${draftForm.slug}`}
                target="_blank"
                rel="noreferrer"
                className="tc-b"
              >
                <Eye /> Preview
              </a>
            </>
          )}
          <button
            type="button"
            onClick={handleSaveDraftForm}
            disabled={saving}
            className="tc-b p"
          >
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            Save form
          </button>
        </div>
      </div>
    );
  }

  // ==================== RESPONSES & MODERATION VIEW ====================
  if (view === "responses" && activeForm) {
    const statusBadgeClass = (s: FormResponseStatus = "pending") => {
      if (s === "approved")
        return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
      if (s === "reviewed")
        return "bg-blue-500/15 text-blue-500 border-blue-500/30";
      if (s === "rejected")
        return "bg-red-500/15 text-red-500 border-red-500/30";
      return "bg-amber-500/15 text-amber-500 border-amber-500/30";
    };

    const countsByStatus = {
      pending: activeResponses.filter((r) => !r.status || r.status === "pending")
        .length,
      reviewed: activeResponses.filter((r) => r.status === "reviewed").length,
      approved: activeResponses.filter((r) => r.status === "approved").length,
      rejected: activeResponses.filter((r) => r.status === "rejected").length,
    };

    const questions = (activeForm.questions || []).filter(
      (q) => q.type !== "section"
    );

    return (
      <div className="tc-wrap space-y-4">
        {/* Top bar — .tc-st 1:1 with Form Builder */}
        <div className="tc-st" style={{ marginTop: 0 }}>
          <div className="tc-sb">
            <div className="tc-sh">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={goToAllForms}
                  className="tc-b"
                >
                  <ArrowLeft className="h-4 w-4" /> All Forms
                </button>
                <div>
                  <h2 style={{ letterSpacing: "-0.02em", textTransform: "none", fontSize: 16, color: "var(--fg)" }}>
                    {activeForm.title}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="tc-url" style={{ height: 28, fontSize: 12 }}>
                      /contributor/form/{activeForm.slug}
                    </span>
                    <span className="text-xs font-semibold text-[var(--mut)]">
                      {activeResponses.length} total response(s)
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openBuilder(activeForm)}
                  className="tc-b"
                >
                  Edit Questions
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportSheet(activeForm, activeResponses)}
                  disabled={activeResponses.length === 0}
                  className="tc-b g"
                  title="1-click download as .xlsx (compatible with Google Sheets & Excel)"
                >
                  <FileSpreadsheet className="h-4 w-4" /> Download Sheet (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => void handleOpenGoogleSheets(activeForm, activeResponses)}
                  disabled={activeResponses.length === 0}
                  className="tc-b p"
                  title="Copy formatted responses & open a new Google Sheet"
                >
                  <ExternalLink className="h-4 w-4" /> Google Sheets
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv(activeForm, activeResponses)}
                  disabled={activeResponses.length === 0}
                  className="tc-b"
                >
                  <Download className="h-4 w-4" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => void loadAll()}
                  className="tc-b"
                >
                  <RefreshCw className="h-4 w-4" /> Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-tabs (.tc-tb pill bar) + Status Counters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="tc-tb">
            <button
              type="button"
              aria-pressed={respTab === "responses"}
              onClick={() => setRespTab("responses")}
            >
              <Inbox className="h-4 w-4 inline mr-1.5" />
              Submissions &amp; Moderation <em>({activeResponses.length})</em>
            </button>
            <button
              type="button"
              aria-pressed={respTab === "summary"}
              onClick={() => setRespTab("summary")}
            >
              <BarChart3 className="h-4 w-4 inline mr-1.5" />
              Analytics Summary
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-500 font-bold border border-amber-500/20">
              Pending: {countsByStatus.pending}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-blue-500/10 text-blue-500 font-bold border border-blue-500/20">
              Reviewed: {countsByStatus.reviewed}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
              Approved: {countsByStatus.approved}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-red-500/10 text-red-500 font-bold border border-red-500/20">
              Rejected: {countsByStatus.rejected}
            </span>
          </div>
        </div>

        {respTab === "summary" ? (
          <div className="space-y-4">
            {activeResponses.length === 0 ? (
              <div className="tc-em">
                <BarChart3 className="mx-auto h-10 w-10 text-[var(--mut)] mb-3" />
                <p>No responses yet to analyze.</p>
              </div>
            ) : (
              questions.map((q) => {
                const answered = activeResponses
                  .map((r) => r.answers?.[q.id])
                  .filter((v) =>
                    Array.isArray(v) ? v.length > 0 : Boolean(String(v || "").trim())
                  );

                const showBreakdown =
                  q.type === "multiple_choice" ||
                  q.type === "checkboxes" ||
                  q.type === "dropdown" ||
                  q.type === "linear_scale";

                const tally: Record<string, number> = {};
                if (showBreakdown) {
                  for (const val of answered) {
                    const items = Array.isArray(val) ? val : [String(val)];
                    for (const item of items) {
                      const k = item.trim();
                      if (!k) continue;
                      tally[k] = (tally[k] || 0) + 1;
                    }
                  }
                }
                const entries = Object.entries(tally).sort((a, b) => b[1] - a[1]);

                return (
                  <div key={q.id} className="tc-st" style={{ marginTop: 0 }}>
                    <div className="tc-sb space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[var(--fg)]">{q.title}</h3>
                          <p className="text-xs font-semibold text-[var(--mut)] mt-0.5">
                            {answered.length} response(s) · {q.type.replace("_", " ")}
                          </p>
                        </div>
                      </div>

                      {showBreakdown ? (
                        <div className="space-y-2.5 pt-1">
                          {entries.length === 0 ? (
                            <p className="text-xs text-[var(--mut)]">No selections yet.</p>
                          ) : (
                            entries.map(([optLabel, cnt]) => {
                              const pct =
                                answered.length > 0
                                  ? Math.round((cnt / answered.length) * 100)
                                  : 0;
                              return (
                                <div key={optLabel} className="space-y-1.5">
                                  <div className="flex justify-between text-xs">
                                    <span className="font-semibold text-[var(--fg)]">{optLabel}</span>
                                    <span className="font-semibold text-[var(--mut)]">
                                      {cnt} ({pct}%)
                                    </span>
                                  </div>
                                  <div className="h-2.5 w-full rounded-full bg-[var(--sub)] overflow-hidden">
                                    <div
                                      className="h-full rounded-full"
                                      style={{ width: `${pct}%`, background: "#16a34a" }}
                                    />
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      ) : (
                        <div className="max-h-48 overflow-y-auto space-y-2 pt-1">
                          {answered.slice(0, 12).map((val, i) => (
                            <div
                              key={i}
                              className="rounded-[13px] border border-[var(--bd)] bg-[var(--sub)] px-3.5 py-2.5 text-xs font-medium text-[var(--fg)]"
                            >
                              {formatAnswerValue(val)}
                            </div>
                          ))}
                          {answered.length > 12 && (
                            <p className="text-[11px] font-semibold text-[var(--mut)]">
                              + {answered.length - 12} more response(s)
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Search + Status Filter (.tc-st) */}
            <div className="tc-st" style={{ marginTop: 0 }}>
              <div className="tc-sb flex flex-wrap items-center gap-3" style={{ padding: "16px 20px" }}>
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--mut)] pointer-events-none" />
                  <input
                    type="text"
                    value={respSearch}
                    onChange={(e) => setRespSearch(e.target.value)}
                    placeholder="Search responses by name, email, or answer..."
                    className="tc-in"
                    style={{ paddingLeft: 40, height: 46 }}
                  />
                </div>

                <div className="tc-sw min-w-[180px]">
                  <select
                    value={respStatusFilter}
                    onChange={(e) =>
                      setRespStatusFilter(
                        e.target.value as "all" | FormResponseStatus
                      )
                    }
                    className="tc-sl"
                    style={{ height: 46 }}
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending Review</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <ChevronDown />
                </div>
              </div>
            </div>

            {filteredResponses.length === 0 ? (
              <div className="tc-em">
                <Inbox className="mx-auto h-10 w-10 text-[var(--mut)] mb-3" />
                <p>No matching submissions found.</p>
              </div>
            ) : (
              filteredResponses.map((r) => {
                const st = (r.status || "pending") as FormResponseStatus;
                const currentNote =
                  noteDrafts[r.id] !== undefined
                    ? noteDrafts[r.id]
                    : r.adminNote || "";

                return (
                  <div key={r.id} className="tc-st" style={{ marginTop: 0 }}>
                    <div className="tc-sb space-y-5">
                      <div className="tc-sh border-b border-[var(--bd)] pb-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              className="text-lg font-extrabold text-[var(--fg)]"
                              style={{ fontFamily: 'var(--font-display), "Bricolage Grotesque", sans-serif', letterSpacing: "-0.03em" }}
                            >
                              {r.submitterName || "Anonymous Submission"}
                            </h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase ${statusBadgeClass(st)}`}
                            >
                              {st}
                            </span>
                            {r.promotedContributorId && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/25">
                                Promoted to Team
                              </span>
                            )}
                            {r.emailVerified && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/25">
                                <ShieldCheck className="h-3 w-3" /> Email Verified
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-medium text-[var(--mut)] mt-1">
                            {r.submitterEmail ? `${r.submitterEmail} · ` : ""}
                            {new Date(r.submittedAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openPromoteModal(activeForm, r)}
                            className="tc-b p"
                            style={{ height: 40, padding: "0 14px", fontSize: 13 }}
                            title="Publish applicant to the Contributors Directory"
                          >
                            <UserPlus className="h-4 w-4" />
                            {r.promotedContributorId
                              ? "Update Contributor"
                              : "Promote to Contributor"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateResponse(
                                activeForm.id,
                                r.id,
                                "approved",
                                currentNote
                              )
                            }
                            disabled={moderatingId === r.id}
                            className="tc-b g"
                            style={{ height: 40, padding: "0 14px", fontSize: 13 }}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateResponse(
                                activeForm.id,
                                r.id,
                                "reviewed",
                                currentNote
                              )
                            }
                            disabled={moderatingId === r.id}
                            className="tc-b"
                            style={{ height: 40, padding: "0 14px", fontSize: 13 }}
                          >
                            Mark Reviewed
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateResponse(
                                activeForm.id,
                                r.id,
                                "rejected",
                                currentNote
                              )
                            }
                            disabled={moderatingId === r.id}
                            className="tc-b"
                            style={{ height: 40, padding: "0 14px", fontSize: 13, color: "#ef4444" }}
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteResponse(activeForm.id, r.id)
                            }
                            disabled={moderatingId === r.id}
                            className="tc-ib d"
                            title="Delete response"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Answers Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {questions.map((q) => {
                          const rawVal = r.answers?.[q.id];
                          const formatted = formatAnswerValue(rawVal);
                          const isImg =
                            q.type === "file_upload" &&
                            typeof rawVal === "string" &&
                            Boolean(rawVal.trim());
                          const isLink =
                            q.type === "url" &&
                            typeof rawVal === "string" &&
                            /^https?:\/\//i.test(rawVal);

                          return (
                            <div
                              key={q.id}
                              className={`rounded-[14px] border border-[var(--bd)] bg-[var(--sub)] p-3.5 ${
                                q.type === "paragraph" ? "md:col-span-2" : ""
                              }`}
                            >
                              <p className="text-[11.5px] font-bold text-[var(--mut)]">
                                {q.title}
                              </p>
                              {isImg ? (
                                <div className="mt-2 flex items-center gap-3">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={rawVal as string}
                                    alt="Applicant upload"
                                    className="h-14 w-14 rounded-xl object-cover border border-[var(--bd)]"
                                  />
                                  <a
                                    href={rawVal as string}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs font-semibold underline truncate text-[var(--acc)]"
                                  >
                                    Open Uploaded Photo
                                  </a>
                                </div>
                              ) : isLink ? (
                                <a
                                  href={rawVal as string}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-1.5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--acc)] underline break-all"
                                >
                                  {formatted}
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                </a>
                              ) : (
                                <p className="mt-1.5 text-[14px] font-semibold text-[var(--fg)] whitespace-pre-wrap break-words">
                                  {formatted}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Admin Moderation Note */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <MessageSquare className="h-4 w-4 text-[var(--mut)] shrink-0" />
                        <input
                          type="text"
                          value={currentNote}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [r.id]: e.target.value,
                            }))
                          }
                          placeholder="Internal moderation note (only visible to admins)..."
                          className="tc-in flex-1 min-w-[200px]"
                          style={{ height: 42, fontSize: 13.5 }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleModerateResponse(
                              activeForm.id,
                              r.id,
                              st,
                              currentNote
                            )
                          }
                          disabled={moderatingId === r.id}
                          className="tc-b"
                          style={{ height: 42, padding: "0 16px", fontSize: 13 }}
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Promote to Contributor Modal */}
        {promoteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="diu-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--bd)] pb-3">
                <div>
                  <h3 className="text-base font-bold">
                    Promote Applicant to Contributors Wall
                  </h3>
                  <p className="text-xs text-[var(--mut)]">
                    Review auto-extracted fields before publishing cleanly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPromoteTarget(null)}
                  className="p-1.5 rounded-lg border border-[var(--bd)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-[var(--mut)]">Name *</label>
                  <input
                    type="text"
                    value={promoteTarget.name}
                    onChange={(e) =>
                      setPromoteTarget({ ...promoteTarget, name: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">Role</label>
                  <input
                    type="text"
                    value={promoteTarget.role}
                    onChange={(e) =>
                      setPromoteTarget({ ...promoteTarget, role: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">Department</label>
                  <input
                    type="text"
                    value={promoteTarget.department}
                    onChange={(e) =>
                      setPromoteTarget({
                        ...promoteTarget,
                        department: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">Batch</label>
                  <input
                    type="text"
                    value={promoteTarget.batch}
                    onChange={(e) =>
                      setPromoteTarget({ ...promoteTarget, batch: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">Directory Tier</label>
                  <select
                    value={promoteTarget.tier}
                    onChange={(e) =>
                      setPromoteTarget({
                        ...promoteTarget,
                        tier: e.target.value as "contributor" | "lead" | "advisor",
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  >
                    <option value="contributor">Open Source Contributor</option>
                    <option value="lead">Project Lead</option>
                    <option value="advisor">Faculty Advisor</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">Designation (Optional)</label>
                  <input
                    type="text"
                    value={promoteTarget.designation}
                    onChange={(e) =>
                      setPromoteTarget({
                        ...promoteTarget,
                        designation: e.target.value,
                      })
                    }
                    placeholder="e.g. Full Stack / SWE Student"
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">GitHub URL</label>
                  <input
                    type="text"
                    value={promoteTarget.githubUrl}
                    onChange={(e) =>
                      setPromoteTarget({
                        ...promoteTarget,
                        githubUrl: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">LinkedIn URL</label>
                  <input
                    type="text"
                    value={promoteTarget.linkedinUrl}
                    onChange={(e) =>
                      setPromoteTarget({
                        ...promoteTarget,
                        linkedinUrl: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">Facebook / Contact Link</label>
                  <input
                    type="text"
                    value={promoteTarget.messageUrl}
                    onChange={(e) =>
                      setPromoteTarget({
                        ...promoteTarget,
                        messageUrl: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--mut)]">Profile Photo URL</label>
                  <input
                    type="text"
                    value={promoteTarget.imageUrl}
                    onChange={(e) =>
                      setPromoteTarget({
                        ...promoteTarget,
                        imageUrl: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-semibold text-[var(--mut)]">Bio / Quote</label>
                  <textarea
                    rows={2}
                    value={promoteTarget.description}
                    onChange={(e) =>
                      setPromoteTarget({
                        ...promoteTarget,
                        description: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--bd)]">
                <button
                  type="button"
                  onClick={() => setPromoteTarget(null)}
                  className="diu-bt"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPromote}
                  disabled={promoting}
                  className="diu-bt p"
                >
                  {promoting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Publish Contributor & Approve
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== FORMS LIST DASHBOARD ====================
  return (
    <div className="space-y-4">
      {/* KPI Bar + Create Action */}
      <div className="diu-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
              Total Forms
            </p>
            <p className="text-2xl font-extrabold">{kpiStats.totalForms}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
              Active Live
            </p>
            <p className="text-2xl font-extrabold text-emerald-500">
              {kpiStats.activeForms}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
              Total Responses
            </p>
            <p className="text-2xl font-extrabold">{kpiStats.totalResponses}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
              Pending Review
            </p>
            <p className="text-2xl font-extrabold text-amber-500">
              {kpiStats.pendingResponses}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="diu-bt"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="diu-bt p"
          >
            <Plus className="h-4 w-4" /> Create New Form
          </button>
        </div>
      </div>

      {/* Forms Cards */}
      {forms.length === 0 ? (
        <div className="diu-card p-12 text-center space-y-3">
          <ClipboardList className="mx-auto h-10 w-10 text-[var(--mut)]" />
          <h3 className="text-base font-bold">No Contributor Forms Created Yet</h3>
          <p className="text-xs text-[var(--mut)] max-w-md mx-auto">
            Create Google Forms–style application forms, volunteer surveys, or feedback forms with automatic 8-character random URLs like{" "}
            <code className="font-mono">/contributor/form/a8k2m9p4</code>.
          </p>
          <div>
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="diu-bt p"
            >
              <Sparkles className="h-4 w-4" /> Create First Form
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {forms.map((form) => {
            const respList = responsesByForm[form.id] || [];
            const respCount = respList.length || Number(form.responseCount || 0);
            const pendingCnt = respList.filter(
              (r) => !r.status || r.status === "pending"
            ).length;

            return (
              <div key={form.id} className="diu-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            form.status === "active"
                              ? "bg-emerald-500/15 text-emerald-500"
                              : form.status === "closed"
                                ? "bg-amber-500/15 text-amber-500"
                                : "bg-[var(--sub)] text-[var(--mut)]"
                          }`}
                        >
                          {form.status}
                        </span>
                        <span className="text-[11px] text-[var(--mut)]">
                          {(form.questions || []).filter((q) => q.type !== "section").length}{" "}
                          question(s)
                        </span>
                      </div>
                      <h3 className="text-base font-bold leading-snug">
                        {form.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleFormStatus(form)}
                      className="diu-bt text-xs shrink-0"
                      title={
                        form.status === "active" ? "Close Form" : "Reopen Form"
                      }
                    >
                      {form.status === "active" ? (
                        <>
                          <Lock className="h-3.5 w-3.5" /> Close
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5" /> Activate
                        </>
                      )}
                    </button>
                  </div>

                  {form.description && (
                    <p className="text-xs text-[var(--mut)] line-clamp-2">
                      {form.description}
                    </p>
                  )}

                  {/* 8-char URL pill bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2">
                    <code className="text-xs font-mono text-[var(--fg)]">
                      /contributor/form/{form.slug}
                    </code>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(form.slug)}
                        className="diu-bt text-[11px] py-1 px-2"
                      >
                        {copiedSlug === form.slug ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        Copy
                      </button>
                      <a
                        href={`/contributor/form/${form.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="diu-bt text-[11px] py-1 px-2"
                      >
                        <ExternalLink className="h-3 w-3" /> Open
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--bd)]">
                  <button
                    type="button"
                    onClick={() => openResponses(form.id)}
                    className="diu-bt p text-xs"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Responses ({respCount})
                    {pendingCnt > 0 && (
                      <span className="ml-1 rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-bold text-black">
                        {pendingCnt} new
                      </span>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openBuilder(form)}
                      className="diu-bt text-xs"
                    >
                      Edit Builder
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateForm(form)}
                      disabled={saving}
                      className="diu-bt text-xs"
                      title="Duplicate Form"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteForm(form)}
                      className="diu-bt text-xs text-red-500"
                      title="Delete Form"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Form Preset Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="diu-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--bd)] pb-3">
              <div>
                <h3 className="text-base font-bold">Create Contributor Form</h3>
                <p className="text-xs text-[var(--mut)]">
                  Choose a Google Forms–ready template or start blank. An 8-character random link will be generated automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1.5 rounded-lg border border-[var(--bd)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {FORM_PRESET_TEMPLATES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => startFromTemplate(preset)}
                  className="w-full text-left rounded-xl border border-[var(--bd)] bg-[var(--bg)] p-4 transition hover:border-[var(--primary)] hover:bg-[var(--sub)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{preset.name}</span>
                    <span className="text-[11px] font-semibold text-[var(--mut)]">
                      Use Template →
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--mut)]">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
