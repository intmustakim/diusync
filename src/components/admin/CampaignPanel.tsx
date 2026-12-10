"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Send,
  Mail,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Search,
  Sparkles,
  AlertCircle,
  Eye,
  FileText,
  Loader2,
  ShieldCheck,
  Settings,
  Check,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { auth } from "@/lib/firebase";
import { renderCampaignHtml } from "@/lib/campaign-template";
import "./campaign-panel.css";

interface RecipientItem {
  email: string;
  status: "pending" | "sent" | "failed" | "skipped";
  sentAt?: string;
  error?: string;
}

export function CampaignPanel() {
  // Campaign Setup State (Default: 1:1 diu-sync-email.html)
  const [campaignName, setCampaignName] = useState("Fall 2026 Class & Exam Routine Launch");
  const [subject, setSubject] = useState("Fall 2026 Class & Exam Routine is Ready");
  const [senderName, setSenderName] = useState("DIU Sync");
  const [tagText, setTagText] = useState("New Semester · Fall 2026");
  const [badgeText, setBadgeText] = useState("Official Update");
  const [headline, setHeadline] = useState("Class & Exam\nRoutine is\nReady.");
  const [greeting, setGreeting] = useState("Hello DIUians,");
  const [preheader, setPreheader] = useState("Routine tracker, question bank & campus directory — all in one portal.");
  const [content, setContent] = useState(
    "DIU Sync has been fully updated for the new semester. Browse your complete **class schedule**, track **room changes**, and view **faculty initials** in real-time.\n\nSection routine, previous exam question papers, or teacher consultation hours — everything is in one seamless portal."
  );
  const [ctaText, setCtaText] = useState("Open DIU Sync Portal");
  const [ctaUrl, setCtaUrl] = useState("https://diusync.com");

  // Audience State
  const [rawEmailsInput, setRawEmailsInput] = useState("");
  const [recipients, setRecipients] = useState<RecipientItem[]>([]);
  const [activeTab, setActiveTab] = useState<"audience" | "content" | "preview" | "logs">("audience");

  // Dispatch Controls
  const [ratePerMinute, setRatePerMinute] = useState<number>(30); // 30 emails / minute
  const [status, setStatus] = useState<"idle" | "running" | "paused" | "completed">("idle");
  const [logFilter, setLogFilter] = useState<string>("all");
  const [logSearch, setLogSearch] = useState<string>("");

  // Test Email Modal
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  // References for dispatch loop
  const isRunningRef = useRef(false);
  const recipientsRef = useRef<RecipientItem[]>([]);
  recipientsRef.current = recipients;

  // Load saved campaign from local storage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("diusync_campaign_cache");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.recipients && Array.isArray(parsed.recipients)) {
          setRecipients(parsed.recipients);
        }
        if (parsed.campaignName) setCampaignName(parsed.campaignName);
        if (parsed.subject) setSubject(parsed.subject);
        if (parsed.senderName) setSenderName(parsed.senderName);
        if (parsed.tagText) setTagText(parsed.tagText);
        if (parsed.badgeText) setBadgeText(parsed.badgeText);
        if (parsed.headline) setHeadline(parsed.headline);
        if (parsed.greeting) setGreeting(parsed.greeting);
        if (parsed.preheader) setPreheader(parsed.preheader);
        if (parsed.content) setContent(parsed.content);
        if (parsed.ctaText) setCtaText(parsed.ctaText);
        if (parsed.ctaUrl) setCtaUrl(parsed.ctaUrl);
      }
    } catch (e) {
      // Ignore cache error
    }
  }, []);

  // Save to local storage whenever recipients change
  useEffect(() => {
    try {
      if (recipients.length > 0) {
        localStorage.setItem(
          "diusync_campaign_cache",
          JSON.stringify({
            recipients,
            campaignName,
            subject,
            senderName,
            tagText,
            badgeText,
            headline,
            greeting,
            preheader,
            content,
            ctaText,
            ctaUrl,
          })
        );
      }
    } catch (e) {
      // Ignore storage error
    }
  }, [recipients, campaignName, subject, senderName, tagText, badgeText, headline, greeting, preheader, content, ctaText, ctaUrl]);

  // Audience Parsing & Deduplication
  const parsedEmailAnalysis = useMemo(() => {
    const rawLines = rawEmailsInput
      .split(/[\n,;\t]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validEmails = rawLines.filter((em) => emailRegex.test(em));
    const uniqueEmails = Array.from(new Set(validEmails));
    const duplicateCount = validEmails.length - uniqueEmails.length;

    // Check how many already exist in recipient list
    const existingSet = new Set(recipients.map((r) => r.email));
    const brandNew = uniqueEmails.filter((em) => !existingSet.has(em));

    return {
      rawCount: rawLines.length,
      validCount: validEmails.length,
      uniqueCount: uniqueEmails.length,
      duplicateCount,
      brandNewCount: brandNew.length,
      brandNewEmails: brandNew,
    };
  }, [rawEmailsInput, recipients]);

  // Import Parsed Emails to Queue
  const handleImportAudience = () => {
    if (parsedEmailAnalysis.brandNewEmails.length === 0) {
      toast.error("No new valid email addresses found to import.");
      return;
    }

    const newItems: RecipientItem[] = parsedEmailAnalysis.brandNewEmails.map((email) => ({
      email,
      status: "pending",
    }));

    setRecipients((prev) => [...prev, ...newItems]);
    setRawEmailsInput("");
    toast.success(`Successfully added ${newItems.length} unique recipients to queue!`);
  };

  // Calculations
  const stats = useMemo(() => {
    const total = recipients.length;
    const sent = recipients.filter((r) => r.status === "sent").length;
    const failed = recipients.filter((r) => r.status === "failed").length;
    const skipped = recipients.filter((r) => r.status === "skipped").length;
    const pending = recipients.filter((r) => r.status === "pending").length;
    const deliveryRate = total > 0 && sent + failed > 0 ? ((sent / (sent + failed)) * 100).toFixed(1) : "100";
    const percentComplete = total > 0 ? ((sent + failed + skipped) / total) * 100 : 0;

    return { total, sent, failed, skipped, pending, deliveryRate, percentComplete };
  }, [recipients]);

  // Dispatch Worker Execution (Sends in slices matching ratePerMinute)
  useEffect(() => {
    if (status !== "running") {
      isRunningRef.current = false;
      return;
    }

    isRunningRef.current = true;
    let timer: NodeJS.Timeout | null = null;

    // Dispatches a batch every interval
    // For 30 emails / minute: we send 5 emails every 10 seconds (5 * 6 = 30/min)
    const chunkSize = Math.max(2, Math.round(ratePerMinute / 6));
    const intervalMs = Math.round((60 * 1000) / (ratePerMinute / chunkSize));

    const dispatchNextSlice = async () => {
      if (!isRunningRef.current) return;

      const currentList = recipientsRef.current;
      const pendingSlice = currentList.filter((r) => r.status === "pending").slice(0, chunkSize);

      if (pendingSlice.length === 0) {
        setStatus("completed");
        toast.success("🎉 Campaign finished! All recipients have been processed.");
        return;
      }

      const emailList = pendingSlice.map((r) => r.email);

      try {
        const token = await auth.currentUser?.getIdToken();
        const res = await fetch("/api/admin/campaign/batch", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            campaignId: campaignName.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
            recipients: emailList,
            subject,
            senderName,
            tagText,
            badgeText,
            headline,
            greeting,
            preheader,
            content,
            ctaText,
            ctaUrl,
          }),
        });

        const data = await res.json();

        if (res.ok && data.results) {
          // Update recipients status
          setRecipients((prev) =>
            prev.map((item) => {
              const match = data.results.find(
                (resItem: any) => resItem.email.toLowerCase() === item.email.toLowerCase()
              );
              if (match) {
                return {
                  ...item,
                  status: match.status,
                  sentAt: match.status === "sent" ? new Date().toLocaleTimeString() : undefined,
                  error: match.error,
                };
              }
              return item;
            })
          );
        } else {
          console.error("Batch error:", data.error);
        }
      } catch (err: any) {
        console.error("Network error during batch dispatch:", err);
      }

      // Schedule next slice
      if (isRunningRef.current) {
        timer = setTimeout(dispatchNextSlice, intervalMs);
      }
    };

    // Trigger initial batch
    void dispatchNextSlice();

    return () => {
      isRunningRef.current = false;
      if (timer) clearTimeout(timer);
    };
  }, [status, ratePerMinute, campaignName, subject, senderName, tagText, badgeText, headline, greeting, preheader, content, ctaText, ctaUrl]);

  // Start Campaign
  const handleStartCampaign = () => {
    if (stats.pending === 0) {
      toast.error("No pending recipients in queue. Please import email addresses first.");
      return;
    }
    setStatus("running");
    toast.success(`🚀 Campaign started! Dispatching at ${ratePerMinute} emails/minute.`);
  };

  // Pause Campaign
  const handlePauseCampaign = () => {
    setStatus("paused");
    toast.info("⏸️ Campaign paused. You can resume anytime.");
  };

  // Reset Queue
  const handleResetQueue = () => {
    if (confirm("Are you sure you want to clear all recipients and start fresh?")) {
      setStatus("idle");
      setRecipients([]);
      localStorage.removeItem("diusync_campaign_cache");
      toast.success("Recipient queue cleared.");
    }
  };

  // Send Test Email
  const handleSendTestEmail = async () => {
    if (!testEmailAddress || !testEmailAddress.includes("@")) {
      toast.error("Please enter a valid test email address.");
      return;
    }

    setSendingTest(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/admin/campaign/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          to: testEmailAddress,
          subject,
          senderName,
          tagText,
          badgeText,
          headline,
          greeting,
          preheader,
          content,
          ctaText,
          ctaUrl,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Test email delivered to ${testEmailAddress}! Check your inbox.`);
        setIsTestModalOpen(false);
      } else {
        toast.error(data.error || "Failed to send test email.");
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to connect to SMTP server.");
    } finally {
      setSendingTest(false);
    }
  };

  // Export CSV Report
  const handleExportCsv = () => {
    if (recipients.length === 0) {
      toast.error("No recipient logs available to export.");
      return;
    }

    const headers = "Email,Status,Dispatched At,Error Details\n";
    const rows = recipients
      .map(
        (r) =>
          `"${r.email}","${r.status}","${r.sentAt || ""}","${(r.error || "").replace(/"/g, '""')}"`
      )
      .join("\n");

    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `diusync_campaign_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Delivery report exported as CSV.");
  };

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return recipients.filter((r) => {
      const matchFilter = logFilter === "all" || r.status === logFilter;
      const matchSearch =
        !logSearch || r.email.toLowerCase().includes(logSearch.toLowerCase().trim());
      return matchFilter && matchSearch;
    });
  }, [recipients, logFilter, logSearch]);

  // Live Template Preview HTML (1:1 with diu-sync-email.html)
  const previewHtml = useMemo(() => {
    return renderCampaignHtml({
      title: subject,
      preheader,
      tagText,
      badgeText,
      headline,
      greeting,
      content,
      ctaText,
      ctaUrl,
      recipientEmail: "student@diu.edu.bd",
    });
  }, [subject, preheader, tagText, badgeText, headline, greeting, content, ctaText, ctaUrl]);

  return (
    <div className="diu-cmp-wrap">
      {/* 1:1 Page Header */}
      <div>
        <h1>Email Campaign Manager</h1>
        <p className="diu-cmp-lead">
          Automated bulk email delivery, rate throttling, de-duplication, and real-time delivery reports.
        </p>
      </div>

      {/* Top Status & Action Bar */}
      <div className="diu-cmp-top-bar">
        <div className="diu-cmp-badge-smtp">
          <i className={status === "running" ? "pulse" : ""}></i>
          <span>Gmail SMTP Connected</span>
          <span style={{ opacity: 0.6, fontSize: "11.5px" }}>· 500 Daily Quota Safe</span>
        </div>

        <div className="diu-cmp-top-actions">
          <button
            type="button"
            className="diu-cmp-btn"
            onClick={() => setIsTestModalOpen(true)}
          >
            <Send className="h-4 w-4" />
            Send Test Email
          </button>
          <button
            type="button"
            className="diu-cmp-btn"
            onClick={handleExportCsv}
            disabled={recipients.length === 0}
          >
            <Download className="h-4 w-4" />
            Export Report (CSV)
          </button>
        </div>
      </div>

      {/* KPI Metric Stat Cards */}
      <div className="diu-cmp-stats-grid">
        <div className="diu-cmp-stat-card">
          <small>
            <Users className="h-3.5 w-3.5" />
            Total Targeted
          </small>
          <b>{stats.total.toLocaleString()}</b>
        </div>
        <div className="diu-cmp-stat-card">
          <small style={{ color: "#10b981" }}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Delivered
          </small>
          <b style={{ color: "#10b981" }}>{stats.sent.toLocaleString()}</b>
        </div>
        <div className="diu-cmp-stat-card">
          <small style={{ color: "#f59e0b" }}>
            <Clock className="h-3.5 w-3.5" />
            Pending in Queue
          </small>
          <b style={{ color: "#f59e0b" }}>{stats.pending.toLocaleString()}</b>
        </div>
        <div className="diu-cmp-stat-card">
          <small style={{ color: "#ef4444" }}>
            <XCircle className="h-3.5 w-3.5" />
            Failed / Bounces
          </small>
          <b style={{ color: "#ef4444" }}>{stats.failed.toLocaleString()}</b>
        </div>
        <div className="diu-cmp-stat-card">
          <small>
            <Zap className="h-3.5 w-3.5" />
            Delivery Rate
          </small>
          <b>{stats.deliveryRate}%</b>
        </div>
      </div>

      {/* Main Campaign Control Center */}
      <div className="diu-cmp-controller">
        <div className="diu-cmp-ctrl-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 800 }}>Campaign Dispatcher</h3>
              <span className={`diu-cmp-status-pill ${status}`}>
                ● {status.toUpperCase()}
              </span>
            </div>
            <p style={{ margin: "4px 0 0", color: "var(--mut)", fontSize: "13px" }}>
              {status === "running"
                ? `Actively sending batches at ${ratePerMinute} emails/min. Safe anti-burst delay applied.`
                : status === "paused"
                ? "Campaign is paused. Click Resume to continue."
                : status === "completed"
                ? "All recipients in the queue have been dispatched."
                : "Queue is ready. Click Start to begin sending."}
            </p>
          </div>

          <div className="diu-cmp-ctrl-actions">
            {/* Speed Selector */}
            <div className="diu-cmp-speed-select">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              <label htmlFor="cmp-speed" style={{ cursor: "pointer" }}>Rate:</label>
              <select
                id="cmp-speed"
                value={ratePerMinute}
                onChange={(e) => setRatePerMinute(Number(e.target.value))}
                disabled={status === "running"}
              >
                <option value={10}>10 emails / min (Every 6s)</option>
                <option value={20}>20 emails / min (Every 3s)</option>
                <option value={30}>30 emails / min (Every 2s) [Recommended]</option>
                <option value={45}>45 emails / min (Every 1.3s)</option>
              </select>
            </div>

            {/* Play / Pause / Reset Buttons */}
            {status !== "running" ? (
              <button
                type="button"
                className="diu-cmp-btn primary"
                onClick={handleStartCampaign}
                disabled={stats.pending === 0}
              >
                <Play className="h-4 w-4 fill-current" />
                {stats.sent > 0 ? "Resume Campaign" : "Start Campaign"}
              </button>
            ) : (
              <button
                type="button"
                className="diu-cmp-btn danger"
                onClick={handlePauseCampaign}
              >
                <Pause className="h-4 w-4 fill-current" />
                Pause Campaign
              </button>
            )}

            <button
              type="button"
              className="diu-cmp-btn"
              onClick={handleResetQueue}
              disabled={status === "running" || recipients.length === 0}
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="diu-cmp-progress-wrap">
          <div className="diu-cmp-progress-meta">
            <span>
              Dispatched {stats.sent + stats.failed} of {stats.total} recipients
            </span>
            <span>{stats.percentComplete.toFixed(1)}%</span>
          </div>
          <div className="diu-cmp-progress-track">
            <div
              className="diu-cmp-progress-bar"
              style={{ width: `${stats.percentComplete}%` }}
            />
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="diu-cmp-tabs" role="tablist">
        <button
          type="button"
          className="diu-cmp-tab-btn"
          aria-selected={activeTab === "audience"}
          onClick={() => setActiveTab("audience")}
        >
          <Users className="h-4 w-4" />
          1. Audience Importer ({recipients.length})
        </button>
        <button
          type="button"
          className="diu-cmp-tab-btn"
          aria-selected={activeTab === "content"}
          onClick={() => setActiveTab("content")}
        >
          <FileText className="h-4 w-4" />
          2. Content &amp; Template
        </button>
        <button
          type="button"
          className="diu-cmp-tab-btn"
          aria-selected={activeTab === "preview"}
          onClick={() => setActiveTab("preview")}
        >
          <Eye className="h-4 w-4" />
          3. Live Email Preview
        </button>
        <button
          type="button"
          className="diu-cmp-tab-btn"
          aria-selected={activeTab === "logs"}
          onClick={() => setActiveTab("logs")}
        >
          <Clock className="h-4 w-4" />
          4. Delivery Logs &amp; Report ({recipients.length})
        </button>
      </div>

      {/* TAB 1: AUDIENCE IMPORTER */}
      {activeTab === "audience" && (
        <div className="diu-cmp-panel">
          <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: 800 }}>
            Import Email Addresses (Up to 2,000+ Users)
          </h3>
          <p style={{ margin: "0 0 16px", color: "var(--mut)", fontSize: "14px" }}>
            Paste raw emails below (separated by newlines, commas, or spaces). The system will automatically remove duplicates and exclude any users who were already sent to during this campaign.
          </p>

          <textarea
            className="diu-cmp-textarea"
            placeholder="paste your list of emails here:&#10;student1@diu.edu.bd&#10;student2@diu.edu.bd, faculty@diu.edu.bd&#10;..."
            value={rawEmailsInput}
            onChange={(e) => setRawEmailsInput(e.target.value)}
          />

          {rawEmailsInput.trim().length > 0 && (
            <div className="diu-cmp-cleaner-summary">
              <span>
                Detected: <b className="diu-cmp-cleaner-pill">{parsedEmailAnalysis.rawCount}</b>
              </span>
              <span>•</span>
              <span>
                Valid Emails: <b className="diu-cmp-cleaner-pill">{parsedEmailAnalysis.validCount}</b>
              </span>
              <span>•</span>
              <span>
                Duplicates Removed: <b className="diu-cmp-cleaner-pill">{parsedEmailAnalysis.duplicateCount}</b>
              </span>
              <span>•</span>
              <span>
                Net New to Queue:{" "}
                <b className="diu-cmp-cleaner-pill" style={{ color: "#10b981" }}>
                  {parsedEmailAnalysis.brandNewCount}
                </b>
              </span>
            </div>
          )}

          <div style={{ marginTop: "18px", display: "flex", gap: "10px" }}>
            <button
              type="button"
              className="diu-cmp-btn primary"
              onClick={handleImportAudience}
              disabled={parsedEmailAnalysis.brandNewCount === 0}
            >
              <Users className="h-4 w-4" />
              Load {parsedEmailAnalysis.brandNewCount} Recipients to Queue
            </button>
            {rawEmailsInput && (
              <button
                type="button"
                className="diu-cmp-btn"
                onClick={() => setRawEmailsInput("")}
              >
                Clear Input
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CONTENT & TEMPLATE */}
      {activeTab === "content" && (
        <div className="diu-cmp-panel">
          <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: 800 }}>
            Announcement Message &amp; Template Configuration
          </h3>
          <p style={{ margin: "0 0 20px", color: "var(--mut)", fontSize: "14px" }}>
            Customize the email subject, headlines, body text, and call-to-action buttons.
          </p>

          <div className="diu-cmp-form-grid">
            <div className="diu-cmp-fg">
              <label className="diu-cmp-label">Campaign Title (Internal)</label>
              <input
                className="diu-cmp-input"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g. DIUSync Semester Routine Launch 2026"
              />
            </div>

            <div className="diu-cmp-fg">
              <label className="diu-cmp-label">Sender Name (Shown in Inbox)</label>
              <input
                className="diu-cmp-input"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="e.g. DIU Sync Campus Hub"
              />
            </div>

            <div className="diu-cmp-fg full">
              <label className="diu-cmp-label">Email Subject Line</label>
              <input
                className="diu-cmp-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Fall 2026 Class & Exam Routine is Ready"
              />
            </div>

            <div className="diu-cmp-fg">
              <label className="diu-cmp-label">Category Tagline (Lime Accent)</label>
              <input
                className="diu-cmp-input"
                value={tagText}
                onChange={(e) => setTagText(e.target.value)}
                placeholder="e.g. New Semester · Fall 2026"
              />
            </div>

            <div className="diu-cmp-fg">
              <label className="diu-cmp-label">Top Pill Badge</label>
              <input
                className="diu-cmp-input"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="e.g. Official Update"
              />
            </div>

            <div className="diu-cmp-fg">
              <label className="diu-cmp-label">Hero Headline (Multiline support)</label>
              <textarea
                className="diu-cmp-textarea"
                style={{ minHeight: "80px" }}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Class & Exam\nRoutine is\nReady."
              />
            </div>

            <div className="diu-cmp-fg">
              <label className="diu-cmp-label">Inbox Snippet / Preheader</label>
              <textarea
                className="diu-cmp-textarea"
                style={{ minHeight: "80px" }}
                value={preheader}
                onChange={(e) => setPreheader(e.target.value)}
                placeholder="Routine tracker, question bank & campus directory — all in one portal."
              />
            </div>

            <div className="diu-cmp-fg full">
              <label className="diu-cmp-label">Salutation / Greeting</label>
              <input
                className="diu-cmp-input"
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                placeholder="e.g. Hello DIUians,"
              />
            </div>

            <div className="diu-cmp-fg full">
              <label className="diu-cmp-label">Message Body (Paragraphs)</label>
              <textarea
                className="diu-cmp-textarea"
                style={{ minHeight: "140px" }}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter announcement text..."
              />
            </div>

            <div className="diu-cmp-fg">
              <label className="diu-cmp-label">Primary Button Text</label>
              <input
                className="diu-cmp-input"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                placeholder="e.g. Open DIU Sync Portal →"
              />
            </div>

            <div className="diu-cmp-fg">
              <label className="diu-cmp-label">Primary Button Link</label>
              <input
                className="diu-cmp-input"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                placeholder="https://diusync.com"
              />
            </div>
          </div>

          <div style={{ marginTop: "24px" }}>
            <button
              type="button"
              className="diu-cmp-btn primary"
              onClick={() => {
                setActiveTab("preview");
                toast.success("Content saved! Switched to live preview.");
              }}
            >
              <Eye className="h-4 w-4" />
              Preview Live Email
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE PREVIEW */}
      {activeTab === "preview" && (
        <div className="diu-cmp-panel">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "16px",
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 800 }}>
                Live Email Template Preview
              </h3>
              <p style={{ margin: "2px 0 0", color: "var(--mut)", fontSize: "13px" }}>
                This is exactly how recipients will receive and view your campaign in Gmail &amp; mobile clients.
              </p>
            </div>
            <button
              type="button"
              className="diu-cmp-btn"
              onClick={() => setIsTestModalOpen(true)}
            >
              <Send className="h-3.5 w-3.5" />
              Send to My Email
            </button>
          </div>

          <div
            style={{
              borderRadius: "16px",
              overflow: "hidden",
              border: "1px solid var(--bd)",
              background: "#f6f5f0",
              padding: "16px",
            }}
          >
            <iframe
              srcDoc={previewHtml}
              title="Email Preview"
              style={{
                width: "100%",
                height: "650px",
                border: "none",
                borderRadius: "12px",
                background: "#ffffff",
              }}
            />
          </div>
        </div>
      )}

      {/* TAB 4: DELIVERY LOGS & REPORT */}
      {activeTab === "logs" && (
        <div className="diu-cmp-panel">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 800 }}>
                Live Delivery Logs &amp; Report
              </h3>
              <p style={{ margin: "2px 0 0", color: "var(--mut)", fontSize: "13px" }}>
                Real-time tracking of dispatched emails, delivery timestamps, and failure causes.
              </p>
            </div>

            {/* Filter by status */}
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {["all", "sent", "pending", "failed"].map((f) => (
                <button
                  key={f}
                  type="button"
                  className="diu-cmp-btn"
                  style={{
                    height: "36px",
                    padding: "0 14px",
                    fontSize: "12.5px",
                    background: logFilter === f ? "var(--fg)" : "var(--sub)",
                    color: logFilter === f ? "var(--card)" : "var(--fg)",
                  }}
                  onClick={() => setLogFilter(f)}
                >
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Search bar inside logs */}
          <div style={{ marginBottom: "12px" }}>
            <input
              className="diu-cmp-input"
              style={{ height: "40px" }}
              placeholder="Search recipient email..."
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
            />
          </div>

          {filteredLogs.length === 0 ? (
            <div style={{ padding: "40px 12px", textAlign: "center", color: "var(--mut)" }}>
              No delivery logs found matching the filter.
            </div>
          ) : (
            <div className="diu-cmp-table-wrap">
              <table className="diu-cmp-table">
                <thead>
                  <tr>
                    <th>Recipient</th>
                    <th>Status</th>
                    <th>Dispatched Time</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.slice(0, 100).map((r, idx) => (
                    <tr key={`${r.email}_${idx}`}>
                      <td style={{ fontWeight: 600 }}>{r.email}</td>
                      <td>
                        <span className={`diu-cmp-tag ${r.status}`}>
                          {r.status === "sent" && "✓ "}
                          {r.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ color: "var(--mut)", fontSize: "12.5px" }}>
                        {r.sentAt || "Pending"}
                      </td>
                      <td style={{ color: "var(--mut)", fontSize: "12px" }}>
                        {r.error ? (
                          <span style={{ color: "#ef4444" }}>{r.error}</span>
                        ) : r.status === "sent" ? (
                          "200 OK Delivered"
                        ) : (
                          "Queued for dispatch"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredLogs.length > 100 && (
                <p style={{ textAlign: "center", color: "var(--mut)", fontSize: "12.5px", marginTop: "12px" }}>
                  Showing first 100 of {filteredLogs.length} logs. Export CSV to view full dataset.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Send Test Email Modal */}
      {isTestModalOpen && (
        <div className="diu-cmp-modal-scrim" onClick={() => !sendingTest && setIsTestModalOpen(false)}>
          <div className="diu-cmp-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Send Test Email Preview</h3>
            <p style={{ color: "var(--mut)", fontSize: "13.5px", marginTop: "6px" }}>
              Enter your email address to receive an instant live preview copy of the email template before blasting to users.
            </p>

            <div style={{ marginTop: "18px" }}>
              <label className="diu-cmp-label">Your Email Address</label>
              <input
                className="diu-cmp-input"
                type="email"
                placeholder="e.g. you@gmail.com or admin@diu.edu.bd"
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                autoFocus
              />
            </div>

            <div style={{ marginTop: "22px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="diu-cmp-btn"
                disabled={sendingTest}
                onClick={() => setIsTestModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="diu-cmp-btn primary"
                disabled={sendingTest}
                onClick={handleSendTestEmail}
              >
                {sendingTest ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Send Test Now
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default CampaignPanel;

