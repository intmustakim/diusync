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
} from "lucide-react";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { ref, onValue, update, remove, set, push, serverTimestamp } from "firebase/database";
import { useDepartments, useActiveVersionId, useDirectory } from "@/lib/db";
import { DEFAULT_DEPARTMENT } from "@/lib/departments";
import "./admin-dashboard.css";

export function CRManagerPanel() {
  const { departments } = useDepartments();
  const [activeTab, setActiveTab] = useState<"crs" | "requests" | "settings">("crs");
  const [requests, setRequests] = useState<any[]>([]);
  const [approvedCRs, setApprovedCRs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
        const reqList = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));
        setRequests(reqList.filter((req) => req.status === "pending"));
        setApprovedCRs(reqList.filter((req) => req.status === "approved"));
      } else {
        setRequests([]);
        setApprovedCRs([]);
      }
      setLoading(false);
    });

    const settingsRef = ref(db, "crSettings");
    onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        setFastTrackLinks(snapshot.val().fastTrackLinks || []);
        setCommunityLinks(snapshot.val().communityLinks || []);
      }
    });

    return () => unsubscribe();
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
    } catch {
      toast.error("Failed to reject request.");
    }
  };

  const handleRevokeCR = async (id: string, name: string) => {
    if (!confirm(`Revoke CR status for ${name}?`)) return;
    try {
      await remove(ref(db, `crRequests/${id}`));
      toast.success(`CR status revoked for ${name}.`);
    } catch {
      toast.error("Failed to remove CR.");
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
      const newRef = push(ref(db, "crRequests"));
      await set(newRef, {
        name: newCRName.trim(),
        email: newCREmail.trim().toLowerCase(),
        department: newCRDept.toUpperCase(),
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
              {approvedCRs.map((cr) => (
                <div key={cr.id} className="diu-ver-item">
                  <div className="diu-ver-top">
                    <div className="min-w-0">
                      <div className="diu-ver-title">
                        <span className="diu-rtn-dept-chip active" style={{ height: "24px", fontSize: "11px", padding: "0 8px" }}>
                          {cr.department || "DEPT"}
                        </span>
                        <span className="text-[var(--fg)]">{cr.name}</span>
                        <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
                          <CheckCircle2 className="h-3 w-3" /> Verified CR
                        </span>
                      </div>

                      <div className="diu-ver-meta">
                        Email: <span className="font-mono text-[var(--fg)]">{cr.email}</span>
                        {cr.phone ? ` · Phone: ${cr.phone}` : ""}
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
                        onClick={() => handleRevokeCR(cr.id, cr.name)}
                        className="diu-bt cf sm"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Revoke CR
                      </button>
                    </div>
                  </div>
                </div>
              ))}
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
              {requests.map((req) => (
                <div key={req.id} className="diu-ver-item">
                  <div className="diu-ver-top">
                    <div className="min-w-0">
                      <div className="diu-ver-title">
                        <span className="diu-rtn-dept-chip active" style={{ height: "24px", fontSize: "11px", padding: "0 8px" }}>
                          {req.department || "DEPT"}
                        </span>
                        <span className="text-[var(--fg)]">{req.name}</span>
                        <span className="diu-doc-pl wn" style={{ height: "24px", fontSize: "11px" }}>
                          <Clock className="h-3 w-3" /> Pending Review
                        </span>
                      </div>

                      <div className="diu-ver-meta">
                        Email: <span className="font-mono text-[var(--fg)]">{req.email}</span>
                        {req.phone ? ` · Phone: ${req.phone}` : ""}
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
                        onClick={() => handleApprove(req.id, req.name)}
                        className="diu-bt p sm"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve CR
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReject(req.id, req.name)}
                        className="diu-bt cf sm"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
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
    </div>
  );
}
