"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  XCircle,
  Info,
  AlertTriangle,
  Bell,
  Send,
  RefreshCw,
  Copy,
  Check,
  Search,
  ChevronDown,
  X,
  ExternalLink,
  Radio,
} from "lucide-react";
import { useBroadcasts, dbWrite } from "@/lib/db";
import { auth } from "@/lib/firebase";
import { toast } from "sonner";
import type { Broadcast } from "@/lib/types";
import "./broadcast-panel.css";

export function BroadcastPanel() {
  const { broadcasts, loading } = useBroadcasts();
  const [isEditing, setIsEditing] = useState<Partial<Broadcast> | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // FCM Live Diagnostics State
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission>("default");
  const [fcmToken, setFcmToken] = useState<string>("");
  const [isRetrievingToken, setIsRetrievingToken] = useState<boolean>(false);
  const [isTestingPush, setIsTestingPush] = useState<boolean>(false);
  const [copiedToken, setCopiedToken] = useState<boolean>(false);
  const [diagnosticError, setDiagnosticError] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setBrowserPerm(Notification.permission);
    }
  }, []);

  const handleRetrieveToken = async () => {
    try {
      setIsRetrievingToken(true);
      setDiagnosticError("");

      if (typeof window === "undefined" || !("Notification" in window)) {
        throw new Error("This browser does not support desktop notifications.");
      }

      const perm = await Notification.requestPermission();
      setBrowserPerm(perm);

      if (perm !== "granted") {
        throw new Error(`Notification permission is "${perm}". Please allow notifications in browser address bar settings.`);
      }

      if (!("serviceWorker" in navigator)) {
        throw new Error("Service Workers are not supported in this browser.");
      }

      const { getFirebaseApp } = await import("@/lib/firebase");
      const { getMessaging, getToken } = await import("firebase/messaging");

      const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
        scope: "/firebase-cloud-messaging-push-scope",
      });

      const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
      if (!vapidKey) {
        throw new Error("NEXT_PUBLIC_FIREBASE_VAPID_KEY is not defined in environment variables.");
      }

      const token = await getToken(getMessaging(getFirebaseApp()), {
        vapidKey,
        serviceWorkerRegistration: reg,
      });

      if (!token) {
        throw new Error("No FCM token returned. Check if VAPID key matches your Firebase project.");
      }

      setFcmToken(token);
      toast.success("FCM Token retrieved and ready for test push!");

      // Register token in database
      await fetch("/api/fcm/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, topics: ["all_users"] }),
      });
    } catch (err: any) {
      console.error(err);
      setDiagnosticError(err.message || String(err));
      toast.error(err.message || "Failed to retrieve FCM token");
    } finally {
      setIsRetrievingToken(false);
    }
  };

  const handleSendDirectTest = async () => {
    if (!fcmToken) {
      toast.error("Please click 'Retrieve Device Token' first!");
      return;
    }

    try {
      setIsTestingPush(true);
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/fcm/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: "🔔 DIUSync Live Test Push",
          description: "Success! Direct push notification to this device works 100%!",
          link: "https://www.diusync.com",
          token: fcmToken,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Push sent! Check your notification banner/drawer.");
      } else {
        throw new Error(data.error || "Failed to send notification");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to deliver test push");
    } finally {
      setIsTestingPush(false);
    }
  };

  const handleCopyToken = () => {
    if (!fcmToken) return;
    navigator.clipboard.writeText(fcmToken);
    setCopiedToken(true);
    toast.success("Token copied to clipboard!");
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing || !isEditing.title || !isEditing.message) return;

    try {
      await dbWrite.saveBroadcast({
        title: isEditing.title,
        message: isEditing.message,
        type: isEditing.type || "info",
        createdAt: isEditing.createdAt || Date.now(),
        active: isEditing.active ?? true,
        link: isEditing.link,
        image: isEditing.image,
        ...(isEditing.id ? { id: isEditing.id } : {}),
      });

      // If the broadcast is active and it's a new broadcast, trigger push notification
      if ((isEditing.active ?? true) && !isEditing.id) {
        try {
          const token = await auth.currentUser?.getIdToken();
          await fetch("/api/broadcast", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              title: isEditing.title,
              body: isEditing.message,
              link: isEditing.link,
              image: isEditing.image,
            }),
          });
        } catch (pushErr) {
          console.error("Failed to trigger push notification:", pushErr);
        }
      }

      setIsEditing(null);
      toast.success(isEditing.id ? "Broadcast updated" : "Broadcast created and announced");
    } catch (err) {
      console.error("Failed to save broadcast:", err);
      toast.error("Failed to save broadcast");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await dbWrite.deleteBroadcast(id);
      setConfirmDeleteId(null);
      toast.success("Broadcast removed");
    } catch (err) {
      console.error("Failed to delete broadcast:", err);
      toast.error("Failed to delete broadcast");
    }
  };

  const toggleActive = async (broadcast: Broadcast) => {
    try {
      await dbWrite.saveBroadcast({
        ...broadcast,
        active: !broadcast.active,
      });
      toast.success(broadcast.active ? "Broadcast deactivated" : "Broadcast activated");
    } catch (err) {
      console.error("Failed to toggle broadcast status:", err);
      toast.error("Failed to toggle broadcast status");
    }
  };

  const filteredBroadcasts = useMemo(() => {
    return broadcasts.filter((b) => {
      const matchType = typeFilter === "all" || b.type === typeFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.message.toLowerCase().includes(q) ||
        (b.link && b.link.toLowerCase().includes(q));
      return matchType && matchSearch;
    });
  }, [broadcasts, typeFilter, search]);

  const activeCount = broadcasts.filter((b) => b.active).length;

  return (
    <div className="diu-bc-wrap">
      {/* Lead Header */}
      <div>
        <h1>Broadcast Messages &amp; Push</h1>
        <p className="diu-bc-lead-sub">
          Send university-wide announcement banners and browser push notifications to all active students.
        </p>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="diu-bc-lay">
        {/* Left Sticky Sidebar */}
        <aside className="diu-bc-side">
          {/* FCM Push Diagnostics Card */}
          <div className="diu-bc-card space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                <Bell className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[var(--fg)] tracking-tight">FCM Push Diagnostics</h3>
                <p className="text-[12px] text-[var(--mut)] truncate">Direct browser push connection</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--sub)] border border-[var(--bd)] space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--mut)] font-medium">Browser State:</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                    browserPerm === "granted"
                      ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                      : browserPerm === "denied"
                      ? "bg-red-500/15 text-red-500 border border-red-500/30"
                      : "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                  }`}
                >
                  {browserPerm}
                </span>
              </div>

              <button
                type="button"
                onClick={handleRetrieveToken}
                disabled={isRetrievingToken}
                className="diu-bc-btn w-full text-xs justify-center"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRetrievingToken ? "animate-spin" : ""}`} />
                {fcmToken ? "Refresh Token" : "Retrieve Device Token"}
              </button>
            </div>

            {diagnosticError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-500 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold">Diagnostics Error: </span>
                  {diagnosticError}
                </div>
              </div>
            )}

            {fcmToken && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--bd)]">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono text-[var(--mut)] truncate bg-[var(--sub)] px-2.5 py-1.5 rounded-lg border border-[var(--bd)] flex-1">
                    {fcmToken.slice(0, 16)}...{fcmToken.slice(-8)}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyToken}
                    className="diu-bc-icon-btn shrink-0"
                    title="Copy full token"
                  >
                    {copiedToken ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSendDirectTest}
                  disabled={isTestingPush}
                  className="diu-bc-btn primary w-full text-xs justify-center"
                >
                  <Send className={`h-3.5 w-3.5 ${isTestingPush ? "animate-pulse" : ""}`} />
                  {isTestingPush ? "Sending Test..." : "Send Instant Test Push"}
                </button>
              </div>
            )}
          </div>

          {/* Quick Stats Card */}
          <div className="diu-bc-card space-y-3">
            <h4 className="text-xs font-bold text-[var(--fg)] uppercase tracking-wider">Broadcast Summary</h4>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                <small className="block text-[11px] text-[var(--mut)] font-semibold">Total Sent</small>
                <b className="text-xl font-extrabold text-[var(--fg)] mt-1 block">{broadcasts.length}</b>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                <small className="block text-[11px] text-[var(--mut)] font-semibold">Active Now</small>
                <b className="text-xl font-extrabold text-emerald-500 mt-1 block">{activeCount}</b>
              </div>
            </div>
            <div className="pt-2 text-[12px] text-[var(--mut)] flex items-center gap-2">
              <Radio className="h-3.5 w-3.5 text-blue-500 shrink-0" />
              <span>Target topic: <code className="text-xs bg-[var(--sub)] px-1.5 py-0.5 rounded border border-[var(--bd)]">all_users</code></span>
            </div>
          </div>
        </aside>

        {/* Right Main Column */}
        <section className="diu-bc-main">
          {/* Search & Type Filter Toolbar */}
          <div className="diu-bc-toolbar">
            <div className="diu-bc-search-wrap">
              <Search className="diu-bc-search-icon" />
              <input
                type="text"
                className="diu-bc-search-input"
                placeholder="Search title, message or action link..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="diu-bc-search-clear"
                  onClick={() => setSearch("")}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="diu-bc-select-wrap">
              <select
                className="diu-bc-select"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types ({broadcasts.length})</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="success">Success</option>
              </select>
              <ChevronDown className="diu-bc-select-arrow" />
            </div>
          </div>

          {/* Action Bar */}
          <div className="diu-bc-action-bar">
            <span className="text-xs font-semibold text-[var(--mut)]">
              Showing {filteredBroadcasts.length} broadcast{filteredBroadcasts.length === 1 ? "" : "s"}
            </span>

            <button
              type="button"
              onClick={() => setIsEditing({ type: "info", active: true })}
              className="diu-bc-btn primary"
            >
              <Plus className="h-4 w-4" />
              <span>New Broadcast</span>
            </button>
          </div>

          {/* Table / List Header */}
          <div className="diu-bc-list-header">
            <div>Notification &amp; Message</div>
            <div>Status</div>
            <div style={{ textAlign: "right" }}>Actions</div>
          </div>

          {/* Broadcast Rows List */}
          {loading ? (
            <div className="diu-bc-card p-12 text-center text-xs text-[var(--mut)]">
              <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-[var(--fg)]" />
              Loading broadcasts...
            </div>
          ) : filteredBroadcasts.length === 0 ? (
            <div className="diu-bc-card p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--sub)] flex items-center justify-center mx-auto text-[var(--mut)]">
                <Bell className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-[var(--fg)]">No broadcasts found</h3>
              <p className="text-xs text-[var(--mut)] max-w-sm mx-auto">
                {search || typeFilter !== "all"
                  ? "Try resetting your search query or filter options."
                  : "Click 'New Broadcast' above to send your first announcement."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBroadcasts.map((b) => {
                const isConfirming = confirmDeleteId === b.id;
                const typeStyle =
                  b.type === "warning"
                    ? { bg: "bg-amber-500/15 text-amber-500 border-amber-500/30", iconBg: "bg-amber-500/15 text-amber-500" }
                    : b.type === "success"
                    ? { bg: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30", iconBg: "bg-emerald-500/15 text-emerald-500" }
                    : { bg: "bg-blue-500/15 text-blue-500 border-blue-500/30", iconBg: "bg-blue-500/15 text-blue-500" };

                return (
                  <div
                    key={b.id}
                    className={`diu-bc-row ${!b.active ? "inactive" : ""}`}
                  >
                    {/* Main Content Box */}
                    <div className="diu-bc-row-content">
                      {/* Icon Avatar */}
                      <div className={`diu-bc-row-avatar ${typeStyle.iconBg}`}>
                        {b.type === "warning" ? (
                          <AlertTriangle className="h-5 w-5" />
                        ) : b.type === "success" ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Info className="h-5 w-5" />
                        )}
                      </div>

                      {/* Details */}
                      <div className="diu-bc-row-details">
                        <div className="diu-bc-row-title-bar">
                          <span className="diu-bc-row-title">{b.title}</span>
                          <span className={`diu-bc-type-badge ${typeStyle.bg}`}>
                            {b.type}
                          </span>
                        </div>

                        <p className="diu-bc-row-message">
                          {b.message}
                        </p>

                        <div className="diu-bc-row-meta">
                          {b.link && (
                            <a
                              href={b.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="diu-bc-row-link"
                            >
                              <span>{b.link}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          <span>{new Date(b.createdAt).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="diu-bc-status-wrap">
                      <span className={`diu-bc-status-badge ${b.active ? "active" : "inactive"}`}>
                        {b.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    {/* Action Buttons */}
                    <div className="diu-bc-actions-wrap">
                      <button
                        type="button"
                        onClick={() => toggleActive(b)}
                        className="diu-bc-icon-btn"
                        title={b.active ? "Deactivate broadcast" : "Activate broadcast"}
                      >
                        {b.active ? (
                          <XCircle className="h-4 w-4 text-amber-500" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsEditing(b)}
                        className="diu-bc-icon-btn"
                        title="Edit broadcast"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (isConfirming) {
                            void handleDelete(b.id);
                          } else {
                            setConfirmDeleteId(b.id);
                            setTimeout(() => setConfirmDeleteId((prev) => (prev === b.id ? null : prev)), 3000);
                          }
                        }}
                        className={`diu-bc-icon-btn danger ${isConfirming ? "confirm" : ""}`}
                        title={isConfirming ? "Confirm permanent delete" : "Delete broadcast"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit Broadcast Modal */}
      {isEditing && (
        <div className="diu-bc-modal-scrim" onClick={() => setIsEditing(null)}>
          <div className="diu-bc-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="diu-bc-modal-header">
              <div>
                <h3>
                  {isEditing.id ? "Edit Broadcast" : "New Broadcast Announcement"}
                </h3>
                <p>
                  Notify students via the live dashboard top bar and push notification drawer.
                </p>
              </div>
              <button
                type="button"
                className="diu-bc-modal-close"
                onClick={() => setIsEditing(null)}
                title="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
              <div className="diu-bc-modal-body">
                <div className="diu-bc-form-group">
                  <label className="diu-bc-form-label">Headline Title *</label>
                  <input
                    required
                    type="text"
                    value={isEditing.title || ""}
                    onChange={(e) => setIsEditing({ ...isEditing, title: e.target.value })}
                    className="diu-bc-form-input"
                    placeholder="e.g. Scheduled System Maintenance"
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="diu-bc-form-group">
                    <label className="diu-bc-form-label">Announcement Type</label>
                    <div className="diu-bc-select-wrap">
                      <select
                        value={isEditing.type || "info"}
                        onChange={(e) => setIsEditing({ ...isEditing, type: e.target.value as any })}
                        className="diu-bc-select"
                      >
                        <option value="info">Info (Blue)</option>
                        <option value="warning">Warning (Amber)</option>
                        <option value="success">Success (Green)</option>
                      </select>
                      <ChevronDown className="diu-bc-select-arrow" />
                    </div>
                  </div>

                  <div className="diu-bc-form-group">
                    <label className="diu-bc-form-label">Action Link (Optional)</label>
                    <input
                      type="url"
                      value={isEditing.link || ""}
                      onChange={(e) => setIsEditing({ ...isEditing, link: e.target.value })}
                      className="diu-bc-form-input"
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <div className="diu-bc-form-group">
                  <label className="diu-bc-form-label">Announcement Message *</label>
                  <textarea
                    required
                    rows={4}
                    value={isEditing.message || ""}
                    onChange={(e) => setIsEditing({ ...isEditing, message: e.target.value })}
                    className="diu-bc-form-textarea"
                    placeholder="Write the full announcement message here..."
                  />
                </div>

                <div className="diu-bc-form-group">
                  <label className="diu-bc-form-label">Image URL (Optional)</label>
                  <input
                    type="url"
                    value={isEditing.image || ""}
                    onChange={(e) => setIsEditing({ ...isEditing, image: e.target.value })}
                    className="diu-bc-form-input"
                    placeholder="https://example.com/banner.png"
                  />
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer pt-1 select-none">
                  <input
                    type="checkbox"
                    checked={isEditing.active ?? true}
                    onChange={(e) => setIsEditing({ ...isEditing, active: e.target.checked })}
                    className="w-4 h-4 rounded border-[var(--bd)] text-blue-600 focus:ring-0 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[var(--fg)]">
                    Active immediately (publish to students right now)
                  </span>
                </label>
              </div>

              <div className="diu-bc-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsEditing(null)}
                  className="diu-bc-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="diu-bc-btn primary"
                >
                  {isEditing.id ? "Save Changes" : "Publish Broadcast"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
