"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Save,
  Lock,
  PowerOff,
  Sliders,
  ShieldCheck,
  Copy,
  Check,
  Eye,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  X,
  ShieldAlert,
} from "lucide-react";
import { dbWrite, useSiteConfig } from "@/lib/db";
import type { MaintenanceConfig, MaintenanceLockMode } from "@/lib/types";
import {
  MAINTENANCE_PAGE_LIST,
  type MaintenancePageDef,
} from "@/components/maintenance/GlobalMaintenanceGuard";
import { MaintenanceModal } from "@/components/maintenance/MaintenanceModal";
import "./admin-dashboard.css";

export function MaintenancePanel() {
  const { config } = useSiteConfig();
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>({
    enabled: false,
    lockMode: "full_lock",
    title: "We're upgrading <em>DIU Sync.</em>",
    message:
      "We are fixing a few critical bugs and building a fresh new design. The site will be back very soon. Thank you for your patience.",
    timerEndsAt: null,
    lockedPages: [],
    allowAdminBypass: true,
    bypassKey: "diusync_preview",
    isFestival: false,
  });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    if (!dirty && config.maintenance) {
      setMaintenance({
        enabled: config.maintenance.enabled ?? false,
        lockMode: config.maintenance.lockMode || "full_lock",
        title: config.maintenance.title || "We're upgrading <em>DIU Sync.</em>",
        message:
          config.maintenance.message ||
          "We are fixing a few critical bugs and building a fresh new design. The site will be back very soon. Thank you for your patience.",
        timerEndsAt: config.maintenance.timerEndsAt ?? null,
        lockedPages: config.maintenance.lockedPages || [],
        allowAdminBypass: config.maintenance.allowAdminBypass ?? true,
        bypassKey: config.maintenance.bypassKey || "diusync_preview",
        isFestival: config.maintenance.isFestival ?? false,
      });
    }
  }, [config, dirty]);

  const save = async () => {
    setSaving(true);
    try {
      await dbWrite.setSiteSection("maintenance", maintenance);
      setDirty(false);
      toast.success(
        maintenance.enabled
          ? "MAINTENANCE MODE IS NOW ACTIVE!"
          : "Maintenance mode disabled. Site is public."
      );
    } catch {
      toast.error("Could not save the changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDirty(true);
    if (!e.target.value) {
      setMaintenance({ ...maintenance, timerEndsAt: null });
      return;
    }
    const timestamp = new Date(e.target.value).getTime();
    setMaintenance({ ...maintenance, timerEndsAt: timestamp });
  };

  const addTimeMinutes = (minutes: number) => {
    setDirty(true);
    const newTimestamp = Date.now() + minutes * 60 * 1000;
    setMaintenance({ ...maintenance, timerEndsAt: newTimestamp });
    toast.info(`Timer set to +${minutes >= 60 ? `${minutes / 60}h` : `${minutes}m`}`);
  };

  const clearTimer = () => {
    setDirty(true);
    setMaintenance({ ...maintenance, timerEndsAt: null });
    toast.info("Countdown timer cleared.");
  };

  const togglePageLock = (pageId: string) => {
    setDirty(true);
    const cur = maintenance.lockedPages || [];
    const next = cur.includes(pageId)
      ? cur.filter((p) => p !== pageId)
      : [...cur, pageId];
    setMaintenance({ ...maintenance, lockedPages: next });
  };

  const handleCopyBypassLink = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const link = `${origin}/?preview=${maintenance.bypassKey}`;
    navigator.clipboard.writeText(link);
    setCopiedKey(true);
    toast.success("Bypass preview link copied!");
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="diu-admin-wrap diu-maintenance-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Maintenance & Emergency Lock</h1>
            <p className="diu-lead-sub">
              Lock the public website during major routine migrations, semester transitions, or emergency database updates.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="diu-bt"
            >
              <Eye className="h-4 w-4" /> Preview Overlay
            </button>
            <button
              type="button"
              onClick={save}
              disabled={!dirty || saving}
              className="diu-bt p"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>System State</small>
          <div className="flex items-center gap-2 mt-1">
            <b className={`text-xl ${maintenance.enabled ? "text-rose-500" : "text-emerald-500"}`}>
              {maintenance.enabled ? "LOCKED" : "PUBLIC"}
            </b>
            <span className={`diu-doc-pl ${maintenance.enabled ? "bd" : "ok"}`} style={{ height: "24px", fontSize: "11px" }}>
              {maintenance.enabled ? <ShieldAlert className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
              {maintenance.enabled ? "Active" : "Normal"}
            </span>
          </div>
          <span>{maintenance.enabled ? "Public access blocked" : "Open for students"}</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Lock Strategy</small>
          <b>{maintenance.lockMode === "full_lock" ? "Full Website Lock" : "Selective Page Lock"}</b>
          <span>
            {maintenance.lockMode === "full_lock" ? "All routes gated" : `${maintenance.lockedPages?.length || 0} pages restricted`}
          </span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Countdown Clock</small>
          <b>
            {maintenance.timerEndsAt && maintenance.timerEndsAt > Date.now()
              ? `${Math.round((maintenance.timerEndsAt - Date.now()) / 60000)}m remaining`
              : "Manual off"}
          </b>
          <span>Auto-expiration timer</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Admin Bypass</small>
          <b>{maintenance.allowAdminBypass ? "Authorized" : "Disabled"}</b>
          <span>Secret key access</span>
        </div>
      </div>

      {/* Main Mode Toggle Card */}
      <div
        className={`diu-card p-6 mt-6 transition-all ${
          maintenance.enabled
            ? "border-rose-500/50 bg-rose-500/5"
            : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--bd)] pb-5">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                maintenance.enabled
                  ? "bg-rose-500/15 text-rose-500"
                  : "bg-[var(--sub)] text-[var(--mut)]"
              }`}
            >
              <PowerOff className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
                Emergency Maintenance Mode Switch
              </h2>
              <p className="text-xs text-[var(--mut)] mt-0.5">
                When toggled ON, students will immediately encounter the maintenance splash screen across all devices.
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            onClick={() => {
              setDirty(true);
              setMaintenance({ ...maintenance, enabled: !maintenance.enabled });
            }}
            className={`px-5 py-2.5 rounded-full font-bold text-xs flex items-center gap-2 transition-all ${
              maintenance.enabled
                ? "bg-rose-600 text-white shadow-lg shadow-rose-600/30"
                : "bg-[var(--sub)] text-[var(--fg)] border border-[var(--bd)] hover:border-[var(--fg)]"
            }`}
          >
            <Lock className="h-4 w-4" />
            {maintenance.enabled ? "MAINTENANCE ACTIVE (CLICK TO DEACTIVATE)" : "TURN ON MAINTENANCE"}
          </button>
        </div>

        {/* Lock Mode Pills */}
        <div className="pt-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Select Lock Scope</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDirty(true);
                  setMaintenance({ ...maintenance, lockMode: "full_lock" });
                }}
                className={`diu-rtn-pill-btn ${maintenance.lockMode === "full_lock" ? "active" : ""}`}
              >
                Full Website Lock (All Pages & Routes)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDirty(true);
                  setMaintenance({ ...maintenance, lockMode: "page_off" });
                }}
                className={`diu-rtn-pill-btn ${maintenance.lockMode === "page_off" ? "active" : ""}`}
              >
                Selective Route Lock (Specific Pages Only)
              </button>
            </div>
          </div>

          {/* Message Customization */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-[var(--fg)]">Modal Headline (HTML allowed)</label>
              <input
                type="text"
                value={maintenance.title}
                onChange={(e) => {
                  setDirty(true);
                  setMaintenance({ ...maintenance, title: e.target.value });
                }}
                className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-[var(--fg)]">Explanatory Message</label>
              <textarea
                value={maintenance.message}
                onChange={(e) => {
                  setDirty(true);
                  setMaintenance({ ...maintenance, message: e.target.value });
                }}
                rows={3}
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />
            </div>
          </div>

          {/* Countdown Timer */}
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--sub)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-400" />
              <h3 className="text-xs font-bold text-[var(--fg)] uppercase tracking-wider">
                Expected Completion Countdown Timer (Optional)
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="datetime-local"
                value={
                  maintenance.timerEndsAt
                    ? new Date(maintenance.timerEndsAt - new Date().getTimezoneOffset() * 60000)
                        .toISOString()
                        .slice(0, 16)
                    : ""
                }
                onChange={handleDateChange}
                className="h-10 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => addTimeMinutes(15)}
                  className="diu-bt sm"
                  style={{ height: "34px", fontSize: "11px" }}
                >
                  +15m
                </button>
                <button
                  type="button"
                  onClick={() => addTimeMinutes(30)}
                  className="diu-bt sm"
                  style={{ height: "34px", fontSize: "11px" }}
                >
                  +30m
                </button>
                <button
                  type="button"
                  onClick={() => addTimeMinutes(60)}
                  className="diu-bt sm"
                  style={{ height: "34px", fontSize: "11px" }}
                >
                  +1h
                </button>
                <button
                  type="button"
                  onClick={() => addTimeMinutes(120)}
                  className="diu-bt sm"
                  style={{ height: "34px", fontSize: "11px" }}
                >
                  +2h
                </button>
                {maintenance.timerEndsAt && (
                  <button
                    type="button"
                    onClick={clearTimer}
                    className="diu-bt cf sm"
                    style={{ height: "34px", fontSize: "11px" }}
                  >
                    Clear Timer
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Selective Pages Selector */}
      {maintenance.lockMode === "page_off" && (
        <div className="diu-card p-6 mt-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
              Select Routes to Lock
            </h2>
            <p className="text-xs text-[var(--mut)] mt-0.5">
              Only checked routes will display the maintenance barrier; unselected routes remain fully operational.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {MAINTENANCE_PAGE_LIST.map((page) => {
              const isLocked = (maintenance.lockedPages || []).includes(page.id);

              return (
                <label
                  key={page.id}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                    isLocked
                      ? "border-rose-500/50 bg-rose-500/10 text-[var(--fg)]"
                      : "border-[var(--bd)] bg-[var(--sub)] text-[var(--mut)] hover:text-[var(--fg)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isLocked}
                    onChange={() => togglePageLock(page.id)}
                    className="mt-0.5 rounded border-[var(--bd)]"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold block text-[var(--fg)] truncate">
                      {page.name}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--mut)] block truncate mt-0.5">
                      {page.badge}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Security & Bypass Key Card */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
          Admin Bypass & Preview Authentication
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Secret Bypass Key</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={maintenance.bypassKey}
                onChange={(e) => {
                  setDirty(true);
                  setMaintenance({ ...maintenance, bypassKey: e.target.value });
                }}
                className="flex-1 h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />
              <button
                type="button"
                onClick={handleCopyBypassLink}
                className="diu-bt sm shrink-0"
              >
                {copiedKey ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy Bypass URL
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-6 pt-5">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--fg)]">
              <input
                type="checkbox"
                checked={maintenance.allowAdminBypass}
                onChange={(e) => {
                  setDirty(true);
                  setMaintenance({ ...maintenance, allowAdminBypass: e.target.checked });
                }}
                className="rounded border-[var(--bd)] h-4 w-4"
              />
              Allow Logged-In Admin Direct Bypass
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--fg)]">
              <input
                type="checkbox"
                checked={maintenance.isFestival}
                onChange={(e) => {
                  setDirty(true);
                  setMaintenance({ ...maintenance, isFestival: e.target.checked });
                }}
                className="rounded border-[var(--bd)] h-4 w-4"
              />
              Festival / Eid Mode
            </label>
          </div>
        </div>
      </div>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-[99999]">
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            className="fixed top-6 right-6 z-[100000] diu-bt p shadow-2xl"
          >
            <X className="h-4 w-4" /> Exit Preview
          </button>
          <MaintenanceModal
            open={true}
            title={maintenance.title}
            message={maintenance.message}
            timerEndsAt={maintenance.timerEndsAt}
            isFestival={maintenance.isFestival}
          />
        </div>
      )}
    </div>
  );
}
