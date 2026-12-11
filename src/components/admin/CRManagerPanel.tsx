"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Check,
  X,
  ShieldCheck,
  Settings,
  Plus,
  UserPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  Trash2,
  UserCheck,
  AlertTriangle,
  Mail,
  Phone,
  Layers,
  Eye,
  IdCard,
  MessageCircle,
  Calendar,
  Pencil,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { ref, onValue, update, remove, set, push, serverTimestamp } from "firebase/database";
import { useDepartments, useActiveVersionId, useDirectory } from "@/lib/db";
import { DEFAULT_DEPARTMENT } from "@/lib/departments";
import "./admin-dashboard.css";

function resolveCR(cr: any) {
  if (!cr) {
    return {
      name: "Unknown CR",
      email: "",
      phone: "",
      whatsapp: "",
      telegram: "",
      photo: "",
    };
  }
  return {
    name: cr.displayName || cr.userName || cr.name || "Unknown CR",
    email: cr.displayEmail || cr.userEmail || cr.email || "",
    phone: cr.displayPhone || cr.personalPhone || cr.phone || "",
    whatsapp: cr.displayWhatsapp || cr.personalWhatsapp || cr.whatsapp || "",
    telegram: cr.telegramNumber || cr.telegram || "",
    photo: cr.displayPhoto || cr.userPhoto || cr.photoURL || cr.photo || "",
  };
}

export function CRManagerPanel() {
  const { departments } = useDepartments();
  const [activeTab, setActiveTab] = useState<"crs" | "requests" | "settings">("crs");
  const [requests, setRequests] = useState<any[]>([]);
  const [approvedCRs, setApprovedCRs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingCR, setViewingCR] = useState<any | null>(null);
  const [isEditingCR, setIsEditingCR] = useState(false);
  const [savingEditCR, setSavingEditCR] = useState(false);
  const [editCRData, setEditCRData] = useState({
    name: "",
    email: "",
    studentId: "",
    department: "",
    batch: "",
    section: "",
    phone: "",
    whatsapp: "",
    telegram: "",
    facebookId: "",
  });

  // Manual CR Modal state
  const [isAddingCR, setIsAddingCR] = useState(false);
  const [newCRName, setNewCRName] = useState("");
  const [newCREmail, setNewCREmail] = useState("");
  const [newCRDept, setNewCRDept] = useState("");
  const [newCRBatch, setNewCRBatch] = useState("");
  const [newCRSection, setNewCRSection] = useState("");
  const [addingCR, setAddingCR] = useState(false);

  // Settings State
  const [fastTrackLinks, setFastTrackLinks] = useState<any[]>([]);
  const [communityLinks, setCommunityLinks] = useState<any[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    const requestsRef = ref(db, "crRequests");

    const unsubscribe = onValue(requestsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const reqList = Object.keys(data).map((key) => {
          const item = data[key];
          return {
            id: key,
            ...item,
            displayName: item.userName || item.name || "Unknown CR",
            displayEmail: item.userEmail || item.email || "",
            displayPhone: item.personalPhone || item.phone || "",
            displayWhatsapp: item.personalWhatsapp || item.whatsapp || "",
            displayPhoto: item.photoURL || item.userPhoto || item.photo || "",
          };
        });
        setRequests(
          reqList.filter(
            (req) => String(req.status || "").trim().toLowerCase() === "pending"
          )
        );
        setApprovedCRs(
          reqList.filter(
            (req) => String(req.status || "").trim().toLowerCase() === "approved"
          )
        );
      } else {
        setRequests([]);
        setApprovedCRs([]);
      }
      setLoading(false);
    });

    const settingsRef = ref(db, "crSettings");
    const unsubscribeSettings = onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        setFastTrackLinks(snapshot.val().fastTrackLinks || []);
        setCommunityLinks(snapshot.val().communityLinks || []);
      }
    });

    return () => {
      unsubscribe();
      unsubscribeSettings();
    };
  }, []);

  const handleSaveSettings = async () => {
    try {
      setSavingSettings(true);
      await set(ref(db, "crSettings"), {
        fastTrackLinks,
        communityLinks,
        updatedAt: serverTimestamp(),
      });
      toast.success("CR settings saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save CR settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const addFastTrackLink = () => {
    setFastTrackLinks((prev) => [
      ...prev,
      { platform: "WhatsApp", title: "WhatsApp", url: "" },
    ]);
  };

  const removeFastTrackLink = (index: number) => {
    setFastTrackLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const updateFastTrackLink = (index: number, field: string, val: string) => {
    setFastTrackLinks((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const addCommunityLink = () => {
    setCommunityLinks((prev) => [
      ...prev,
      { platform: "Facebook", title: "Facebook", url: "" },
    ]);
  };

  const removeCommunityLink = (index: number) => {
    setCommunityLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const updateCommunityLink = (index: number, field: string, val: string) => {
    setCommunityLinks((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const handleApprove = async (id: string, name: string) => {
    try {
      await update(ref(db, `crRequests/${id}`), {
        status: "approved",
        approvedAt: serverTimestamp(),
      });
      toast.success(`Approved ${name} as Class Representative.`);
      if (viewingCR?.id === id) setViewingCR(null);
    } catch {
      toast.error("Failed to approve request.");
    }
  };

  const handleReject = async (id: string, name: string) => {
    try {
      await update(ref(db, `crRequests/${id}`), {
        status: "rejected",
        rejectedAt: serverTimestamp(),
      });
      toast.info(`Application for ${name} rejected.`);
      if (viewingCR?.id === id) setViewingCR(null);
    } catch {
      toast.error("Failed to reject request.");
    }
  };

  const handleRevokeCR = async (id: string, name: string) => {
    try {
      await remove(ref(db, `crRequests/${id}`));
      toast.success(`CR removed & revoked for ${name}.`);
      if (viewingCR?.id === id) setViewingCR(null);
    } catch {
      toast.error("Failed to remove CR.");
    }
  };

  useEffect(() => {
    setIsEditingCR(false);
  }, [viewingCR?.id]);

  const startEditCR = (cr: any) => {
    const info = resolveCR(cr);
    setEditCRData({
      name: info.name === "Unknown CR" ? "" : info.name,
      email: info.email,
      studentId: cr.studentId || "",
      department: (cr.department || "").toLowerCase(),
      batch: cr.batch || "",
      section: cr.section || "",
      phone: info.phone,
      whatsapp: info.whatsapp,
      telegram: info.telegram,
      facebookId: cr.facebookId || "",
    });
    setIsEditingCR(true);
  };

  const handleSaveEditCR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingCR?.id) return;
    const cleanName = editCRData.name.trim();
    const cleanEmail = editCRData.email.trim();
    if (!cleanName) {
      toast.error("Representative name is required.");
      return;
    }

    setSavingEditCR(true);
    try {
      const cleanPhone = editCRData.phone.trim();
      const cleanWhatsapp = editCRData.whatsapp.trim();
      const cleanDept = (editCRData.department || DEFAULT_DEPARTMENT.id)
        .trim()
        .toLowerCase();
      const updates: Record<string, any> = {
        name: cleanName,
        userName: cleanName,
        email: cleanEmail,
        userEmail: cleanEmail,
        studentId: editCRData.studentId.trim(),
        department: cleanDept,
        batch: editCRData.batch.trim(),
        section: editCRData.section.trim().toUpperCase(),
        phone: cleanPhone,
        personalPhone: cleanPhone,
        whatsapp: cleanWhatsapp,
        personalWhatsapp: cleanWhatsapp,
        telegramNumber: editCRData.telegram.trim(),
        facebookId: editCRData.facebookId.trim(),
        updatedAt: serverTimestamp(),
      };
      await update(ref(db, `crRequests/${viewingCR.id}`), updates);
      setViewingCR((prev: any) => (prev ? { ...prev, ...updates } : null));
      setIsEditingCR(false);
      toast.success(`Updated CR details for ${cleanName}.`);
    } catch {
      toast.error("Failed to save CR changes.");
    } finally {
      setSavingEditCR(false);
    }
  };

  const handleCreateManualCR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCRName.trim() || !newCREmail.trim() || !newCRDept || !newCRBatch) {
      toast.error("Please fill in Name, Email, Department, and Batch.");
      return;
    }

    setAddingCR(true);
    try {
      const cleanName = newCRName.trim();
      const cleanEmail = newCREmail.trim().toLowerCase();
      const cleanDept = newCRDept.trim().toLowerCase();
      const newRef = push(ref(db, "crRequests"));
      await set(newRef, {
        name: cleanName,
        userName: cleanName,
        email: cleanEmail,
        userEmail: cleanEmail,
        department: cleanDept,
        batch: newCRBatch.trim(),
        section: newCRSection.trim().toUpperCase() || "ALL",
        status: "approved",
        approvedAt: serverTimestamp(),
        manuallyAdded: true,
      });

      toast.success(`Representative ${newCRName} added.`);
      setIsAddingCR(false);
      setNewCRName("");
      setNewCREmail("");
      setNewCRDept("");
      setNewCRBatch("");
      setNewCRSection("");
    } catch (err: any) {
      toast.error("Failed to add representative.");
    } finally {
      setAddingCR(false);
    }
  };

  return (
    <div className="diu-admin-wrap diu-cr-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">CR Manager</h1>
            <p className="diu-lead-sub">
              Review Class Representative applications, manage verified representatives, and link batch communication channels.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAddingCR(true)}
            className="diu-bt p"
          >
            <UserPlus className="h-4 w-4" /> Add Representative
          </button>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Verified CRs</small>
          <b>{approvedCRs.length}</b>
          <span>Active representatives</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Pending Requests</small>
          <div className="flex items-center gap-2 mt-1">
            <b className={`text-xl ${requests.length > 0 ? "text-amber-500" : ""}`}>
              {requests.length}
            </b>
            {requests.length > 0 && (
              <span className="diu-doc-pl wn" style={{ height: "24px", fontSize: "11px" }}>
                <Clock className="h-3 w-3" /> Review
              </span>
            )}
          </div>
          <span>Awaiting verification</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Department Scope</small>
          <b>{departments.length} Depts</b>
          <span>Campus coverage</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Fast-Track Status</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl text-emerald-500">Live</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <CheckCircle2 className="h-3 w-3" /> Auto
            </span>
          </div>
          <span>Instant validation enabled</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="diu-psr-tabs mt-6">
        <button
          type="button"
          onClick={() => setActiveTab("crs")}
          className={`diu-psr-tab-btn ${activeTab === "crs" ? "active" : ""}`}
        >
          Approved CRs ({approvedCRs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("requests")}
          className={`diu-psr-tab-btn ${activeTab === "requests" ? "active" : ""}`}
        >
          Pending Applications ({requests.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`diu-psr-tab-btn ${activeTab === "settings" ? "active" : ""}`}
        >
          Community Links & Fast-Track
        </button>
      </div>

      {/* Content Panes */}
      <div className="mt-4">
        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--mut)]">
            Loading representative directory...
          </div>
        ) : activeTab === "crs" ? (
          approvedCRs.length === 0 ? (
            <div className="diu-card diu-doc-em p-10 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sub)] text-[var(--mut)]">
                <UserCheck className="h-7 w-7" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-base font-bold text-[var(--fg)]">No verified CRs registered</h3>
                <p className="mt-1 text-xs text-[var(--mut)]">
                  Add verified class representatives manually or approve incoming applications.
                </p>
              </div>
            </div>
          ) : (
            <div className="diu-ver-list">
              {approvedCRs.map((cr) => {
                const info = resolveCR(cr);
                return (
                <div key={cr.id} className="diu-ver-item">
                  <div className="diu-ver-top">
                    <div className="min-w-0">
                      <div className="diu-ver-title">
                        <span className="diu-rtn-dept-chip active" style={{ height: "24px", fontSize: "11px", padding: "0 8px" }}>
                          {(cr.department || "DEPT").toUpperCase()}
                        </span>
                        <span className="text-[var(--fg)]">{info.name}</span>
                        <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
                          <CheckCircle2 className="h-3 w-3" /> Verified CR
                        </span>
                      </div>

                      <div className="diu-ver-meta">
                        Email: <span className="font-mono text-[var(--fg)]">{info.email || "—"}</span>
                        {info.phone ? ` · Phone: ${info.phone}` : ""}
                        {cr.studentId ? ` · ID: ${cr.studentId}` : ""}
                      </div>

                      <div className="diu-ver-tags">
                        <span className="diu-rtn-tag">
                          Batch: {cr.batch}
                        </span>
                        <span className="diu-rtn-tag">
                          Section: {cr.section || "All"}
                        </span>
                      </div>
                    </div>

                    <div className="diu-ver-actions">
                      <button
                        type="button"
                        onClick={() => setViewingCR(cr)}
                        className="diu-bt sm"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRevokeCR(cr.id, info.name)}
                        className="diu-bt cf sm"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Revoke CR
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )
        ) : activeTab === "requests" ? (
          requests.length === 0 ? (
            <div className="diu-card diu-doc-em p-10 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sub)] text-[var(--ok)]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-base font-bold text-[var(--fg)]">No pending applications</h3>
                <p className="mt-1 text-xs text-[var(--mut)]">
                  All submitted student CR requests have been processed.
                </p>
              </div>
            </div>
          ) : (
            <div className="diu-ver-list">
              {requests.map((req) => {
                const info = resolveCR(req);
                return (
                <div key={req.id} className="diu-ver-item">
                  <div className="diu-ver-top">
                    <div className="min-w-0">
                      <div className="diu-ver-title">
                        <span className="diu-rtn-dept-chip active" style={{ height: "24px", fontSize: "11px", padding: "0 8px" }}>
                          {(req.department || "DEPT").toUpperCase()}
                        </span>
                        <span className="text-[var(--fg)]">{info.name}</span>
                        <span className="diu-doc-pl wn" style={{ height: "24px", fontSize: "11px" }}>
                          <Clock className="h-3 w-3" /> Pending Review
                        </span>
                      </div>

                      <div className="diu-ver-meta">
                        Email: <span className="font-mono text-[var(--fg)]">{info.email || "—"}</span>
                        {info.phone ? ` · Phone: ${info.phone}` : ""}
                        {req.studentId ? ` · ID: ${req.studentId}` : ""}
                      </div>

                      <div className="diu-ver-tags">
                        <span className="diu-rtn-tag">Batch: {req.batch}</span>
                        <span className="diu-rtn-tag">Section: {req.section}</span>
                      </div>
                    </div>

                    <div className="diu-ver-actions">
                      <button
                        type="button"
                        onClick={() => setViewingCR(req)}
                        className="diu-bt sm"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApprove(req.id, info.name)}
                        className="diu-bt p sm"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve CR
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReject(req.id, info.name)}
                        className="diu-bt cf sm"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )
        ) : (
          /* Settings Pane */
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 sm:p-7 space-y-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-blue-500" />
                <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
                  CR Verification Settings
                </h2>
              </div>
              <p className="text-xs text-[var(--mut)]">
                Configure the fast-track approval links shown to students after they submit a CR access request.
              </p>
            </div>

            {/* Fast-Track Approval Links */}
            <div className="space-y-3 pt-1">
              <div>
                <h3 className="text-xs font-bold text-[var(--fg)] tracking-wide">
                  Fast-Track Approval Links
                </h3>
                <p className="text-[11px] text-[var(--mut)] mt-0.5">
                  Links shown prominently for immediate CR verification.
                </p>
              </div>

              <div className="space-y-2.5">
                {fastTrackLinks.map((link, idx) => (
                  <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <div className="w-36 shrink-0">
                      <select
                        value={link.platform || "WhatsApp"}
                        onChange={(e) => updateFastTrackLink(idx, "platform", e.target.value)}
                        className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      >
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Telegram">Telegram</option>
                        <option value="Facebook">Facebook</option>
                        <option value="Email">Email</option>
                        <option value="Discord">Discord</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="w-36 shrink-0">
                      <input
                        type="text"
                        value={link.title || ""}
                        onChange={(e) => updateFastTrackLink(idx, "title", e.target.value)}
                        placeholder="Label"
                        className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>

                    <div className="flex-1 min-w-[200px]">
                      <input
                        type="text"
                        value={link.url || ""}
                        onChange={(e) => updateFastTrackLink(idx, "url", e.target.value)}
                        placeholder="https://..."
                        className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFastTrackLink(idx)}
                      className="w-9 h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] flex items-center justify-center text-red-500 hover:bg-red-500/10 shrink-0 transition"
                      title="Remove link"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addFastTrackLink}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--bd)] bg-[var(--sub)] text-xs font-semibold text-[var(--fg)] hover:bg-[var(--card)] transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Link</span>
                </button>
              </div>
            </div>

            {/* General Community Links */}
            <div className="border-t border-[var(--bd)] pt-5 space-y-3">
              <div>
                <h3 className="text-xs font-bold text-[var(--fg)] tracking-wide">
                  General Community Links
                </h3>
                <p className="text-[11px] text-[var(--mut)] mt-0.5">
                  Secondary links shown below for general student communities.
                </p>
              </div>

              <div className="space-y-2.5">
                {communityLinks.map((link, idx) => (
                  <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <div className="w-36 shrink-0">
                      <select
                        value={link.platform || "Facebook"}
                        onChange={(e) => updateCommunityLink(idx, "platform", e.target.value)}
                        className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      >
                        <option value="Facebook">Facebook</option>
                        <option value="Telegram">Telegram</option>
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Email">Email</option>
                        <option value="Discord">Discord</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="w-36 shrink-0">
                      <input
                        type="text"
                        value={link.title || ""}
                        onChange={(e) => updateCommunityLink(idx, "title", e.target.value)}
                        placeholder="Label"
                        className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>

                    <div className="flex-1 min-w-[200px]">
                      <input
                        type="text"
                        value={link.url || ""}
                        onChange={(e) => updateCommunityLink(idx, "url", e.target.value)}
                        placeholder="https://..."
                        className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeCommunityLink(idx)}
                      className="w-9 h-9 rounded-xl border border-[var(--bd)] bg-[var(--sub)] flex items-center justify-center text-red-500 hover:bg-red-500/10 shrink-0 transition"
                      title="Remove link"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addCommunityLink}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--bd)] bg-[var(--sub)] text-xs font-semibold text-[var(--fg)] hover:bg-[var(--card)] transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Link</span>
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--bd)]">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="diu-bt p"
              >
                {savingSettings ? "Saving Settings..." : "Save Settings"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manual Add CR Modal */}
      {isAddingCR && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddingCR(false);
          }}
        >
          <div className="diu-modal-box max-w-md animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-blue-500" />
                <h3 className="text-base font-bold text-[var(--fg)]">Add Representative</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingCR(false)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManualCR}>
              <div className="diu-modal-body space-y-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Representative Name *</label>
                  <input
                    type="text"
                    required
                    value={newCRName}
                    onChange={(e) => setNewCRName(e.target.value)}
                    placeholder="e.g. Nur Said"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Student DIU Email *</label>
                  <input
                    type="email"
                    required
                    value={newCREmail}
                    onChange={(e) => setNewCREmail(e.target.value)}
                    placeholder="username@diu.edu.bd"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[var(--fg)]">Department</label>
                    <input
                      type="text"
                      required
                      value={newCRDept}
                      onChange={(e) => setNewCRDept(e.target.value.toUpperCase())}
                      placeholder="SWE"
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] font-bold outline-none focus:border-[var(--fg)]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[var(--fg)]">Batch</label>
                    <input
                      type="text"
                      required
                      value={newCRBatch}
                      onChange={(e) => setNewCRBatch(e.target.value)}
                      placeholder="64"
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[var(--fg)]">Section</label>
                    <input
                      type="text"
                      value={newCRSection}
                      onChange={(e) => setNewCRSection(e.target.value.toUpperCase())}
                      placeholder="A"
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>
                </div>
              </div>

              <div className="diu-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsAddingCR(false)}
                  className="diu-bt sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingCR}
                  className="diu-bt p sm"
                >
                  {addingCR ? "Adding..." : "Confirm & Authorize"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View & Verify CR Modal */}
      {viewingCR && (() => {
        const vInfo = resolveCR(viewingCR);
        return (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingCR(null);
          }}
        >
          <div className="diu-modal-box max-w-lg animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="h-5 w-5 text-blue-500 shrink-0" />
                <h3 className="text-base font-bold text-[var(--fg)] truncate">
                  {isEditingCR ? "Edit CR Information" : "CR Verification Details"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingCR(null)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isEditingCR ? (
              <form onSubmit={handleSaveEditCR}>
                <div className="diu-modal-body space-y-3.5 overflow-x-hidden">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-medium text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        value={editCRData.name}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, name: e.target.value }))
                        }
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Official Email
                      </label>
                      <input
                        type="email"
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        value={editCRData.email}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, email: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Department
                      </label>
                      <select
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        value={editCRData.department}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, department: e.target.value }))
                        }
                      >
                        <option value="">Select Dept</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id.toLowerCase()}>
                            {d.shortName || d.id.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Batch
                      </label>
                      <input
                        type="text"
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        placeholder="e.g. 48"
                        value={editCRData.batch}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, batch: e.target.value }))
                        }
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Section
                      </label>
                      <input
                        type="text"
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono uppercase text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        placeholder="e.g. K"
                        value={editCRData.section}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, section: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Student ID
                      </label>
                      <input
                        type="text"
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        value={editCRData.studentId}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, studentId: e.target.value }))
                        }
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        value={editCRData.phone}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, phone: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        WhatsApp
                      </label>
                      <input
                        type="text"
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        placeholder="01XXXXXXXXX or username"
                        value={editCRData.whatsapp}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, whatsapp: e.target.value }))
                        }
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Telegram
                      </label>
                      <input
                        type="text"
                        className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                        value={editCRData.telegram}
                        onChange={(e) =>
                          setEditCRData((p) => ({ ...p, telegram: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                      Social / Facebook Profile
                    </label>
                    <input
                      type="text"
                      className="w-full min-w-0 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] transition-colors"
                      value={editCRData.facebookId}
                      onChange={(e) =>
                        setEditCRData((p) => ({ ...p, facebookId: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="diu-modal-footer flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsEditingCR(false)}
                    className="diu-bt sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEditCR}
                    className="diu-bt p sm"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingEditCR ? "Saving..." : "Save & Sync"}
                  </button>
                </div>
              </form>
            ) : (
              <>
            <div className="diu-modal-body space-y-4">
              {/* Header Identity Card */}
              <div className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-[var(--bd)] bg-[var(--sub)]">
                {vInfo.photo ? (
                  <img
                    src={vInfo.photo}
                    alt={vInfo.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-[var(--bd)] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[var(--card)] border border-[var(--bd)] flex items-center justify-center font-bold text-base text-[var(--fg)] shrink-0">
                    {vInfo.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[var(--fg)] truncate">
                      {vInfo.name}
                    </span>
                    <span
                      className={`diu-doc-pl ${viewingCR.status === "approved" ? "ok" : "wn"}`}
                      style={{ height: "22px", fontSize: "10.5px" }}
                    >
                      {viewingCR.status === "approved"
                        ? "Verified CR"
                        : "Pending Review"}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[var(--mut)] truncate mt-0.5">
                    {vInfo.email || "No email"}
                  </p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                    <IdCard className="h-3.5 w-3.5" /> Student ID
                  </span>
                  <p className="font-mono font-semibold text-[var(--fg)] mt-1">
                    {viewingCR.studentId || "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" /> Dept / Batch / Section
                  </span>
                  <p className="font-semibold text-[var(--fg)] mt-1 uppercase">
                    {viewingCR.department || "—"} &middot; Batch {viewingCR.batch || "—"} &middot; Sec {viewingCR.section || "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" /> Phone
                  </span>
                  <p className="font-mono font-semibold text-[var(--fg)] mt-1">
                    {vInfo.phone || "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </span>
                  <p className="font-mono font-semibold text-[var(--fg)] mt-1">
                    {vInfo.whatsapp || "—"}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 sm:col-span-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> Official Email
                  </span>
                  <p className="font-mono font-semibold text-[var(--fg)] mt-1 break-all">
                    {vInfo.email || "—"}
                  </p>
                </div>

                {vInfo.telegram && (
                  <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 sm:col-span-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5" /> Telegram
                    </span>
                    <p className="font-mono font-semibold text-[var(--fg)] mt-1 break-all">
                      {vInfo.telegram}
                    </p>
                  </div>
                )}

                {viewingCR.facebookId && (
                  <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 sm:col-span-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                      <ExternalLink className="h-3.5 w-3.5" /> Social Profile
                    </span>
                    <a
                      href={
                        viewingCR.facebookId.startsWith("http")
                          ? viewingCR.facebookId
                          : `https://${viewingCR.facebookId}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:underline font-medium mt-1 inline-flex items-center gap-1 break-all"
                    >
                      {viewingCR.facebookId}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                )}

                {(viewingCR.reference || viewingCR.createdAt) && (
                  <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                    {viewingCR.reference && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">
                          Reference
                        </span>
                        <p className="font-mono font-semibold text-[var(--fg)] mt-0.5">
                          {viewingCR.reference}
                        </p>
                      </div>
                    )}
                    {viewingCR.createdAt && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> Submitted
                        </span>
                        <p className="font-medium text-[var(--fg)] mt-0.5">
                          {new Date(viewingCR.createdAt).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="diu-modal-footer flex-wrap">
              <button
                type="button"
                onClick={() => startEditCR(viewingCR)}
                className="diu-bt sm"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => setViewingCR(null)}
                className="diu-bt sm"
              >
                Close
              </button>
              {viewingCR.status === "pending" ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleReject(viewingCR.id, vInfo.name)}
                    className="diu-bt cf sm"
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(viewingCR.id, vInfo.name)}
                    className="diu-bt p sm"
                  >
                    <Check className="h-3.5 w-3.5" /> Verify &amp; Approve
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRevokeCR(viewingCR.id, vInfo.name)}
                  className="diu-bt cf sm"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Revoke CR
                </button>
              )}
            </div>
              </>
            )}
          </div>
        </div>
        );
      })()}
    </div>
  );
}
