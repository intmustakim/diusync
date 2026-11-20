"use client";

import { useState, useEffect, useRef } from "react";
import {
  ShieldCheck,
  KeyRound,
  Lock,
  Smartphone,
  Mail,
  Copy,
  Eye,
  EyeOff,
  Check,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { adminAuth } from "@/lib/auth";
import { AdminButton, Card, Field, Panel } from "./ui";
import { toast } from "sonner";
import "./admin-dashboard.css";
import "./security-modals.css";

interface SecurityStatus {
  twoStepEmailEnabled: boolean;
  totpEnabled: boolean;
  email: string;
}

function maskEmail(e: string): string {
  if (!e || !e.includes("@")) return e || "";
  const parts = e.split("@");
  const visible = parts[0].slice(0, 2);
  return `${visible}•••••@${parts[1]}`;
}

/**
 * 6-character OTP input group matching diu-sync-disable-2fa-modal.html & connect-authenticator-modal.html
 * 3 inputs + dash line (<i></i>) + 3 inputs
 */
function OtpGroup({
  value,
  onChange,
  onFull,
  digitsOnly = false,
  isBad = false,
  ariaLabel = "6-character code",
}: {
  value: string;
  onChange: (val: string) => void;
  onFull?: (val: string) => void;
  digitsOnly?: boolean;
  isBad?: boolean;
  ariaLabel?: string;
}) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const ok = (char: string) =>
    digitsOnly ? /\d/.test(char) : /[A-Za-z0-9]/.test(char);

  const chars = value.padEnd(6, "").slice(0, 6).split("");

  const handleInputChange = (idx: number, rawVal: string) => {
    const filtered = rawVal.split("").filter(ok);
    if (filtered.length > 1) {
      // Pasted or multiple characters entered in one box
      const full = filtered.slice(0, 6).map((c) => c.toUpperCase()).join("");
      onChange(full);
      const nextFocus = Math.min(full.length, 5);
      inputRefs.current[nextFocus]?.focus();
      if (full.length === 6 && onFull) onFull(full);
      return;
    }

    const nextChars = [...chars];
    const singleChar = filtered[0] ? filtered[0].toUpperCase() : "";
    nextChars[idx] = singleChar;
    const nextVal = nextChars.join("").trimEnd();
    onChange(nextVal);

    if (singleChar && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
    if (nextVal.length === 6 && onFull) {
      onFull(nextVal);
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !chars[idx] && idx > 0) {
      const nextChars = [...chars];
      nextChars[idx - 1] = "";
      onChange(nextChars.join("").trimEnd());
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowLeft" && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = (e.clipboardData || (window as any).clipboardData)?.getData("text") || "";
    const filtered = text.split("").filter(ok).slice(0, 6);
    if (filtered.length > 0) {
      const full = filtered.map((c) => c.toUpperCase()).join("");
      onChange(full);
      const nextFocus = Math.min(full.length, 5);
      inputRefs.current[nextFocus]?.focus();
      if (full.length === 6 && onFull) onFull(full);
    }
  };

  return (
    <div className={`sec-otp ${isBad ? "bad" : ""}`} role="group" aria-label={ariaLabel}>
      {[0, 1, 2].map((idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type={digitsOnly ? "tel" : "text"}
          inputMode={digitsOnly ? "numeric" : "text"}
          maxLength={1}
          placeholder=" "
          value={chars[idx] || ""}
          className={chars[idx] ? "has-val" : ""}
          onChange={(e) => handleInputChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          autoComplete="one-time-code"
          aria-label={`Character ${idx + 1}`}
        />
      ))}
      <i aria-hidden="true" />
      {[3, 4, 5].map((idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type={digitsOnly ? "tel" : "text"}
          inputMode={digitsOnly ? "numeric" : "text"}
          maxLength={1}
          placeholder=" "
          value={chars[idx] || ""}
          className={chars[idx] ? "has-val" : ""}
          onChange={(e) => handleInputChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          autoComplete="one-time-code"
          aria-label={`Character ${idx + 1}`}
        />
      ))}
    </div>
  );
}

export function SecurityPanel({ email, uid }: { email: string; uid: string }) {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<SecurityStatus>({
    twoStepEmailEnabled: true,
    totpEnabled: false,
    email,
  });

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);

  // Modal Open & Type
  const [modalOpen, setModalOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<
    "disable-2fa" | "enable-2fa" | "connect-totp" | "disable-totp" | "change-password" | null
  >(null);

  // Modal Sub-state
  const [emailOtp, setEmailOtp] = useState("");
  const [appOtp, setAppOtp] = useState("");
  const [modalBusy, setModalBusy] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [statusKind, setStatusKind] = useState<"ok" | "er" | "loading" | "">("");
  const [otpBad, setOtpBad] = useState(false);
  const [modalDone, setModalDone] = useState(false);

  // TOTP Wizard Steps: 1, 2, 3
  const [totpStep, setTotpStep] = useState<1 | 2 | 3>(1);
  const [totpSetupData, setTotpSetupData] = useState<{
    secret: string;
    uri: string;
    qrCodeDataUrl: string;
  } | null>(null);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [totpEmailSent, setTotpEmailSent] = useState(false);

  // Resend Countdown
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const lastClipboardRef = useRef<string>("");

  // Load Security Status
  const fetchStatus = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch("/api/admin/security/status", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setStatus({
          twoStepEmailEnabled: data.twoStepEmailEnabled,
          totpEnabled: data.totpEnabled,
          email: data.email || email,
        });
      }
    } catch (err) {
      console.error("Failed to load security status:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  // Modal Resend Countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (modalOpen && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [modalOpen, countdown]);

  // Request Email OTP for security action
  const requestEmailOtp = async (actionLabel: string) => {
    setIsSendingCode(true);
    setStatusMessage("Sending a code to your email…");
    setStatusKind("loading");

    try {
      const res = await fetch("/api/admin/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          action: actionLabel,
          actionUrl: `${window.location.origin}/main/system/security`,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send verification code.");

      setCountdown(60);
      setCanResend(false);
      setStatusMessage("Code sent. Check your inbox.");
      setStatusKind("ok");
      return true;
    } catch (err: any) {
      setStatusMessage("Could not send the code. Try again.");
      setStatusKind("er");
      toast.error(err.message || "Failed to send code.");
      return false;
    } finally {
      setIsSendingCode(false);
    }
  };

  // Clipboard Auto-Detector inside Modal
  useEffect(() => {
    if (!modalOpen || modalDone) return;

    const checkClipboard = async () => {
      try {
        if (!navigator.clipboard?.readText) return;
        const text = await navigator.clipboard.readText();
        if (!text) return;
        const clean = text.trim();
        const match = clean.match(/^[A-Za-z0-9]{6}$/) || clean.match(/\b([A-Za-z0-9]{6})\b/);
        if (match) {
          const detected = (match[1] || match[0]).toUpperCase();
          if (detected !== lastClipboardRef.current) {
            lastClipboardRef.current = detected;

            // If we are in TOTP Step 2 (App Code), only populate if all digits
            if (activeModal === "connect-totp" && totpStep === 2) {
              if (/^\d{6}$/.test(detected)) {
                setAppOtp(detected);
                toast.success(`⚡ Authenticator code detected: ${detected}`);
                setTimeout(() => {
                  setTotpStep(3);
                }, 250);
              }
            } else if (
              activeModal === "disable-2fa" ||
              activeModal === "enable-2fa" ||
              activeModal === "disable-totp" ||
              activeModal === "change-password" ||
              (activeModal === "connect-totp" && totpStep === 3)
            ) {
              setEmailOtp(detected);
              toast.success(`⚡ Verification code auto-detected: ${detected}`);
            }
          }
        }
      } catch {
        // ignore
      }
    };

    const onFocus = () => void checkClipboard();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void checkClipboard();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [modalOpen, modalDone, activeModal, totpStep]);

  // Trigger Step 3 email send automatically when entering step 3
  useEffect(() => {
    if (activeModal === "connect-totp" && totpStep === 3 && !totpEmailSent && modalOpen) {
      setTotpEmailSent(true);
      void requestEmailOtp("Google Authenticator Setup");
    }
  }, [activeModal, totpStep, totpEmailSent, modalOpen]);

  // Handle Copy Secret Key
  const handleCopySecret = () => {
    if (!totpSetupData?.secret) return;
    void navigator.clipboard.writeText(totpSetupData.secret);
    setCopiedKey(true);
    toast.success("Secret key copied to clipboard!");
    setTimeout(() => setCopiedKey(false), 1500);
  };

  // Close & Reset Modal State
  const closeModal = () => {
    setModalOpen(false);
    setTimeout(() => {
      setActiveModal(null);
      setEmailOtp("");
      setAppOtp("");
      setStatusMessage("");
      setStatusKind("");
      setOtpBad(false);
      setModalDone(false);
      setTotpStep(1);
      setTotpEmailSent(false);
      setShowSecretKey(false);
      setCopiedKey(false);
    }, 300);
  };

  // 1. OPEN DISABLE 2FA MODAL
  const handleOpenDisable2Fa = () => {
    setActiveModal("disable-2fa");
    setEmailOtp("");
    setModalDone(false);
    setOtpBad(false);
    setModalOpen(true);
    void requestEmailOtp("Disable 2-Step Verification");
  };

  // 2. OPEN ENABLE 2FA MODAL
  const handleOpenEnable2Fa = () => {
    setActiveModal("enable-2fa");
    setEmailOtp("");
    setModalDone(false);
    setOtpBad(false);
    setModalOpen(true);
    void requestEmailOtp("Enable 2-Step Verification");
  };

  // 3. OPEN CONNECT AUTHENTICATOR MODAL (3 Steps)
  const handleOpenConnectTotp = async () => {
    setActiveModal("connect-totp");
    setEmailOtp("");
    setAppOtp("");
    setTotpStep(1);
    setTotpSetupData(null);
    setModalDone(false);
    setTotpEmailSent(false);
    setModalOpen(true);

    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch("/api/admin/security/setup-totp", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start Authenticator setup.");
      setTotpSetupData(data);
    } catch (err: any) {
      toast.error(err.message || "Failed to setup Authenticator.");
    }
  };

  // 4. OPEN DISABLE AUTHENTICATOR MODAL
  const handleOpenDisableTotp = () => {
    setActiveModal("disable-totp");
    setEmailOtp("");
    setModalDone(false);
    setOtpBad(false);
    setModalOpen(true);
    void requestEmailOtp("Disable Google Authenticator");
  };

  // 5. START CHANGE PASSWORD
  const handleStartChangePassword = () => {
    if (!currentPassword) {
      toast.error("Please enter your current administrative password.");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }
    if (currentPassword === newPassword) {
      toast.error("New password cannot be the same as your current password.");
      return;
    }

    setActiveModal("change-password");
    setEmailOtp("");
    setModalDone(false);
    setOtpBad(false);
    setModalOpen(true);
    void requestEmailOtp("Password Change Verification");
  };

  // SUBMIT CONFIRMATION FOR SENSITIVE ACTIONS
  const handleConfirmSubmit = async () => {
    if (emailOtp.length !== 6) {
      setStatusMessage("Please enter the complete 6-character code.");
      setStatusKind("er");
      return;
    }

    setModalBusy(true);
    setOtpBad(false);

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Not logged in");
      const token = await user.getIdToken();

      if (activeModal === "disable-2fa" || activeModal === "enable-2fa") {
        const nextState = activeModal === "enable-2fa";
        const res = await fetch("/api/admin/security/toggle-2fa", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ enabled: nextState, otp: emailOtp }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update Two-Step Verification.");

        setStatus((prev) => ({ ...prev, twoStepEmailEnabled: nextState }));
        setModalDone(true);
      } else if (activeModal === "connect-totp") {
        if (!appOtp || appOtp.length !== 6) {
          throw new Error("Please enter the 6-digit code from Google Authenticator.");
        }
        const res = await fetch("/api/admin/security/setup-totp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            secret: totpSetupData?.secret,
            totpCode: appOtp,
            emailOtp,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to verify Authenticator setup.");

        setStatus((prev) => ({ ...prev, totpEnabled: true }));
        setModalDone(true);
      } else if (activeModal === "disable-totp") {
        const res = await fetch("/api/admin/security/disable-totp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ otp: emailOtp }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to disable Authenticator.");

        setStatus((prev) => ({ ...prev, totpEnabled: false }));
        setModalDone(true);
      } else if (activeModal === "change-password") {
        const res = await fetch("/api/admin/security/change-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            oldPassword: currentPassword,
            newPassword,
            otp: emailOtp,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to change password.");

        toast.success("Administrative password successfully updated!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        closeModal();
      }
    } catch (err: any) {
      setOtpBad(true);
      setStatusMessage(err.message || "That code is not correct or has expired.");
      setStatusKind("er");
      setTimeout(() => setOtpBad(false), 500);
    } finally {
      setModalBusy(false);
    }
  };

  return (
    <div className="diu-admin-wrap diu-security-wrap">
      {/* 1:1 Lead Section */}
      <div className="diu-fac-lead">
        <h1>Password &amp; Security</h1>
        <p className="diu-lead-sub">
          Manage administrator credentials, session protections, email two-step verification, and Google Authenticator TOTP.
        </p>
      </div>

      {/* Security Overview Cards Grid */}
      <div className="diu-rtn-stat-grid mb-6">
        <div className="diu-rtn-stat-card">
          <small>Security Level</small>
          <div className="flex items-center gap-1.5 mt-1">
            <b className="text-lg">
              {status.twoStepEmailEnabled || status.totpEnabled
                ? "Maximum Protection"
                : "Standard Security"}
            </b>
          </div>
          <span>Account defense</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Admin Account</small>
          <b className="text-base truncate block mt-1" title={email}>{email}</b>
          <span>Authorized session</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>2-Step Verification</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-lg">{status.twoStepEmailEnabled ? "Active (Default)" : "Disabled"}</b>
            <span className={`diu-fac-ini ${status.twoStepEmailEnabled ? "text-emerald-500 bg-emerald-500/10" : "text-amber-500 bg-amber-500/10"}`}>
              {status.twoStepEmailEnabled ? "Enforced" : "Off"}
            </span>
          </div>
          <span>Email 6-digit challenge</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Google Authenticator</small>
          <b className="text-lg mt-1 block">{status.totpEnabled ? "Connected" : "Not Set"}</b>
          <span>Offline TOTP codes</span>
        </div>
      </div>

      <div className="space-y-6">
        {/* SECTION 1: CHANGE ADMINISTRATIVE PASSWORD (WITH OLD PASSWORD) */}
        <div className="diu-fac-cd space-y-4">
          <div className="flex items-center gap-3 border-b border-[var(--bd)] pb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--fg)]">Change Administrative Password</h2>
              <p className="text-xs text-[var(--mut)]">
                Requires your current password and a 6-character email code confirmation.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 max-w-3xl">
            {/* 1. CURRENT / OLD PASSWORD */}
            <div className="relative space-y-1.5">
              <label className="text-xs font-semibold text-[var(--fg)]">Current Password</label>
              <input
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-3 top-8 text-[var(--mut)] hover:text-[var(--fg)] cursor-pointer"
                title={showCurrentPassword ? "Hide password" : "Show password"}
              >
                {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {/* 2. NEW PASSWORD */}
            <div className="relative space-y-1.5">
              <label className="text-xs font-semibold text-[var(--fg)]">New Password</label>
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-8 text-[var(--mut)] hover:text-[var(--fg)] cursor-pointer"
                title={showNewPassword ? "Hide password" : "Show password"}
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {/* 3. CONFIRM NEW PASSWORD */}
            <div className="relative space-y-1.5">
              <label className="text-xs font-semibold text-[var(--fg)]">Confirm New Password</label>
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-8 text-[var(--mut)] hover:text-[var(--fg)] cursor-pointer"
                title={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleStartChangePassword}
                disabled={pwdBusy || !currentPassword || !newPassword || !confirmPassword}
                className="diu-fac-bt p"
              >
                Update Password
              </button>
              <span className="text-xs text-[var(--mut)]">
                A verification code will be sent to your email to authorize the change.
              </span>
            </div>

            <button
              type="button"
              onClick={async () => {
                try {
                  toast.loading("Sending password reset email...", { id: "sec-pwd-reset" });
                  const res = await fetch("/api/admin/send-password-reset", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email }),
                  });
                  if (!res.ok) {
                    await adminAuth.resetPassword(email);
                  }
                  toast.success(`Password reset email sent to ${email}!`, { id: "sec-pwd-reset" });
                } catch (err: any) {
                  toast.error(err.message || "Failed to send reset email.", { id: "sec-pwd-reset" });
                }
              }}
              className="diu-fac-bt text-xs"
            >
              <Mail className="h-3.5 w-3.5 mr-1.5" />
              Send Password Reset Email
            </button>
          </div>
        </div>

        {/* SECTION 2: TWO-STEP EMAIL VERIFICATION TOGGLE */}
        <div className="diu-fac-cd flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[var(--fg)]">Two-Step Verification (Email 2FA)</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    status.twoStepEmailEnabled
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-amber-500/15 text-amber-500"
                  }`}
                >
                  {status.twoStepEmailEnabled ? "Active (Default)" : "Disabled"}
                </span>
              </div>
              <p className="text-xs text-[var(--mut)] mt-1 max-w-xl">
                When enabled, every login attempt sends a 6-character verification code to your email. By default, this is active for maximum security. Changing this setting always requires email code verification.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={status.twoStepEmailEnabled ? handleOpenDisable2Fa : handleOpenEnable2Fa}
            disabled={modalBusy}
            className={`diu-fac-bt shrink-0 ${status.twoStepEmailEnabled ? "rd" : "p"}`}
          >
            {status.twoStepEmailEnabled ? "Disable 2-Step Verification" : "Enable 2-Step Verification"}
          </button>
        </div>

        {/* SECTION 3: GOOGLE AUTHENTICATOR (TOTP) */}
        <div className="diu-fac-cd flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[var(--fg)]">Google Authenticator (App 2FA)</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    status.totpEnabled
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-[var(--sub)] text-[var(--mut)]"
                  }`}
                >
                  {status.totpEnabled ? "Connected & Active" : "Not Configured"}
                </span>
              </div>
              <p className="text-xs text-[var(--mut)] mt-1 max-w-xl">
                Use Google Authenticator, Microsoft Authenticator, or 1Password to generate fast offline 6-digit codes during login. Connecting or disconnecting requires email verification.
              </p>
            </div>
          </div>

          {status.totpEnabled ? (
            <button
              type="button"
              onClick={handleOpenDisableTotp}
              disabled={modalBusy}
              className="diu-fac-bt rd shrink-0"
            >
              Disable Authenticator
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenConnectTotp}
              disabled={modalBusy}
              className="diu-fac-bt p shrink-0"
            >
              Set Up Authenticator
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. DISABLE 2-STEP VERIFICATION MODAL (EXACT HUBUHU diu-sync-disable-2fa-modal.html) */}
      {/* ========================================================================= */}
      <div className="sec-modal-scope">
        {/* Scrim */}
        <div
          className={`sec-scrim ${modalOpen ? "on" : ""}`}
          onClick={closeModal}
          aria-hidden="true"
        />

        {/* MODAL 1: DISABLE 2FA */}
        {activeModal === "disable-2fa" ? (
          <section className={`sec-m d ${modalOpen ? "on" : ""}`} role="dialog" aria-modal="true" aria-labelledby="t-disable">
            <div className="sec-top">
              <span className="sp" />
              <button className="sec-x" onClick={closeModal} aria-label="Close">
                <svg className="i" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>

            {!modalDone ? (
              <div className="sec-body">
                {/* Hero Badge with Shield-X */}
                <div className="sec-hero">
                  <svg className="i" viewBox="0 0 24 24">
                    <path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1zM12 9v4M12 17h.01" />
                  </svg>
                </div>

                <h2 id="t-disable">Turn off 2-step verification?</h2>
                <p className="sec-sub">
                  Your account will be protected by your password alone. Enter the code we emailed you to confirm it is you.
                </p>

                {/* Email chip with masked email */}
                <div className="sec-chip">
                  <svg className="i" viewBox="0 0 24 24">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-10 6L2 7" />
                  </svg>
                  <span>{maskEmail(email)}</span>
                </div>

                {/* Status line */}
                <div className={`sec-st ${statusKind}`} role="status" aria-live="polite">
                  {statusKind === "loading" ? <span className="sec-spin" /> : null}
                  {statusKind === "ok" ? (
                    <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                  ) : null}
                  <span>{statusMessage}</span>
                </div>

                {/* 6-character Alphanumeric OTP */}
                <OtpGroup
                  value={emailOtp}
                  onChange={setEmailOtp}
                  onFull={() => {}}
                  digitsOnly={false}
                  isBad={otpBad}
                  ariaLabel="6-character email code"
                />

                <p className="sec-clipn">
                  <svg className="i" viewBox="0 0 24 24">
                    <rect x="8" y="2" width="8" height="4" rx="1" />
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  </svg>
                  Auto-detects a copied code
                </p>

                <div className="sec-act">
                  <button
                    className="sec-btn d w"
                    disabled={modalBusy || emailOtp.length !== 6}
                    onClick={handleConfirmSubmit}
                  >
                    {modalBusy ? "Verifying…" : "Turn off 2-step verification"}
                  </button>
                  <button className="sec-btn w" onClick={closeModal}>
                    Keep it on
                  </button>
                </div>

                <button
                  className="sec-rs"
                  disabled={!canResend || modalBusy || isSendingCode}
                  onClick={() => void requestEmailOtp("Disable 2-Step Verification")}
                >
                  <svg className="sec-ring" viewBox="0 0 22 22">
                    <circle className="bgc" cx="11" cy="11" r="9" />
                    <circle
                      className="fgc"
                      cx="11"
                      cy="11"
                      r="9"
                      style={{
                        strokeDashoffset: `${56.55 * (1 - countdown / 60)}`,
                      }}
                    />
                  </svg>
                  <span>{canResend ? "Resend code" : `Resend in ${countdown}s`}</span>
                </button>
              </div>
            ) : (
              /* Success / Done view */
              <div className="sec-dn">
                <div className="sec-hero">
                  <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                </div>
                <h2>2-step verification is off</h2>
                <p className="sec-sub">
                  Your account now uses your password only. You can turn it back on any time from security settings.
                </p>
                <button className="sec-btn p w" onClick={closeModal}>
                  Done
                </button>
              </div>
            )}
          </section>
        ) : null}

        {/* ========================================================================= */}
        {/* 2. CONNECT GOOGLE AUTHENTICATOR (EXACT HUBUHU diu-sync-connect-authenticator-modal.html) */}
        {/* ========================================================================= */}
        {activeModal === "connect-totp" ? (
          <section className={`sec-m ${modalOpen ? "on" : ""}`} role="dialog" aria-modal="true" aria-labelledby="t-totp">
            {!modalDone ? (
              <div className="sec-top">
                <button
                  className="sec-bk"
                  style={{ visibility: totpStep > 1 ? "visible" : "hidden" }}
                  onClick={() => setTotpStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3) : 1))}
                  aria-label="Back"
                >
                  <svg className="i" viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                </button>
                <div className="sec-prog" aria-hidden="true">
                  <b className={totpStep >= 1 ? "on" : ""} />
                  <b className={totpStep >= 2 ? "on" : ""} />
                  <b className={totpStep >= 3 ? "on" : ""} />
                </div>
                <button className="sec-x" onClick={closeModal} aria-label="Close">
                  <svg className="i" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
              </div>
            ) : null}

            {!modalDone ? (
              <div className="sec-body">
                <p className="sec-lbl">Step {totpStep} of 3</p>

                {/* STEP 1: SCAN QR CODE */}
                {totpStep === 1 ? (
                  <div className="sec-step">
                    <h2 id="t-totp" style={{ marginTop: 14 }}>Scan with your authenticator app</h2>
                    <p className="sec-sub">Open Google Authenticator or Microsoft Authenticator and scan this code.</p>

                    <div className="sec-qr">
                      {totpSetupData ? (
                        <img
                          src={totpSetupData.qrCodeDataUrl}
                          alt="QR code for your authenticator app"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <span className="sec-spin" />
                          <span>Generating QR code...</span>
                        </div>
                      )}
                    </div>

                    <button
                      className="sec-man"
                      onClick={() => setShowSecretKey(!showSecretKey)}
                      aria-expanded={showSecretKey}
                    >
                      Can&rsquo;t scan? Enter the key instead
                    </button>

                    <div className="sec-key" style={{ display: showSecretKey ? "flex" : "none" }}>
                      <code>{totpSetupData?.secret || "••••••••••••••••"}</code>
                      <button onClick={handleCopySecret} aria-label="Copy secret key">
                        {copiedKey ? (
                          <Check className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div className="sec-act">
                      <button
                        className="sec-btn p w"
                        onClick={() => setTotpStep(2)}
                        disabled={!totpSetupData}
                      >
                        I&rsquo;ve scanned it
                        <svg className="i" viewBox="0 0 24 24" style={{ width: 18, height: 18, marginLeft: 6 }}>
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* STEP 2: ENTER APP CODE (AUTO-ADVANCES TO STEP 3) */}
                {totpStep === 2 ? (
                  <div className="sec-step">
                    <h2 style={{ marginTop: 14 }}>Enter the app code</h2>
                    <p className="sec-sub">Type the 6-digit code shown in your authenticator app.</p>

                    <OtpGroup
                      value={appOtp}
                      onChange={setAppOtp}
                      onFull={() => {
                        setTimeout(() => {
                          setTotpStep(3);
                        }, 250);
                      }}
                      digitsOnly={true}
                      ariaLabel="6-digit app code"
                    />

                    <p className="sec-clipn">
                      <svg className="i" viewBox="0 0 24 24">
                        <rect x="6" y="2" width="12" height="20" rx="3" />
                        <path d="M11 18h2" />
                      </svg>
                      It moves on by itself when you finish
                    </p>
                  </div>
                ) : null}

                {/* STEP 3: CONFIRM WITH EMAIL CODE */}
                {totpStep === 3 ? (
                  <div className="sec-step">
                    <h2 style={{ marginTop: 14 }}>Confirm with your email</h2>
                    <p className="sec-sub">Enter the 6-character code we emailed you.</p>

                    <div className="sec-chip">
                      <svg className="i" viewBox="0 0 24 24">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-10 6L2 7" />
                      </svg>
                      <span>{maskEmail(email)}</span>
                    </div>

                    <div className={`sec-st ${statusKind}`} role="status" aria-live="polite">
                      {statusKind === "loading" ? <span className="sec-spin" /> : null}
                      {statusKind === "ok" ? (
                        <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                      ) : null}
                      <span>{statusMessage}</span>
                    </div>

                    <OtpGroup
                      value={emailOtp}
                      onChange={setEmailOtp}
                      onFull={() => {}}
                      digitsOnly={false}
                      isBad={otpBad}
                      ariaLabel="6-character email code"
                    />

                    <p className="sec-clipn">
                      <svg className="i" viewBox="0 0 24 24">
                        <rect x="8" y="2" width="8" height="4" rx="1" />
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                      </svg>
                      Auto-detects a copied code
                    </p>

                    <div className="sec-act">
                      <button
                        className="sec-btn p w"
                        disabled={modalBusy || emailOtp.length !== 6 || appOtp.length !== 6}
                        onClick={handleConfirmSubmit}
                      >
                        {modalBusy ? "Verifying…" : "Connect authenticator"}
                      </button>
                    </div>

                    <button
                      className="sec-rs"
                      disabled={!canResend || modalBusy || isSendingCode}
                      onClick={() => void requestEmailOtp("Google Authenticator Setup")}
                    >
                      <svg className="sec-ring" viewBox="0 0 22 22">
                        <circle className="bgc" cx="11" cy="11" r="9" />
                        <circle
                          className="fgc"
                          cx="11"
                          cy="11"
                          r="9"
                          style={{
                            strokeDashoffset: `${56.55 * (1 - countdown / 60)}`,
                          }}
                        />
                      </svg>
                      <span>{canResend ? "Resend code" : `Resend in ${countdown}s`}</span>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              /* Success / Done view */
              <div className="sec-dn">
                <div className="sec-hero">
                  <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                </div>
                <h2>Authenticator connected</h2>
                <p className="sec-sub">
                  From now on, signing in asks for the code from your authenticator app.
                </p>
                <button className="sec-btn p w" onClick={closeModal}>
                  Done
                </button>
              </div>
            )}
          </section>
        ) : null}

        {/* ========================================================================= */}
        {/* 3. DISABLE AUTHENTICATOR (DANGER MODAL) */}
        {/* ========================================================================= */}
        {activeModal === "disable-totp" ? (
          <section className={`sec-m d ${modalOpen ? "on" : ""}`} role="dialog" aria-modal="true" aria-labelledby="t-distotp">
            <div className="sec-top">
              <span className="sp" />
              <button className="sec-x" onClick={closeModal} aria-label="Close">
                <svg className="i" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>

            {!modalDone ? (
              <div className="sec-body">
                <div className="sec-hero">
                  <svg className="i" viewBox="0 0 24 24">
                    <path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1zM12 9v4M12 17h.01" />
                  </svg>
                </div>

                <h2 id="t-distotp">Disable Google Authenticator?</h2>
                <p className="sec-sub">
                  Your account will no longer generate fast offline login codes. Enter the code we emailed you to authorize this change.
                </p>

                <div className="sec-chip">
                  <svg className="i" viewBox="0 0 24 24">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-10 6L2 7" />
                  </svg>
                  <span>{maskEmail(email)}</span>
                </div>

                <div className={`sec-st ${statusKind}`} role="status" aria-live="polite">
                  {statusKind === "loading" ? <span className="sec-spin" /> : null}
                  {statusKind === "ok" ? (
                    <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                  ) : null}
                  <span>{statusMessage}</span>
                </div>

                <OtpGroup
                  value={emailOtp}
                  onChange={setEmailOtp}
                  onFull={() => {}}
                  digitsOnly={false}
                  isBad={otpBad}
                  ariaLabel="6-character email code"
                />

                <p className="sec-clipn">
                  <svg className="i" viewBox="0 0 24 24">
                    <rect x="8" y="2" width="8" height="4" rx="1" />
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  </svg>
                  Auto-detects a copied code
                </p>

                <div className="sec-act">
                  <button
                    className="sec-btn d w"
                    disabled={modalBusy || emailOtp.length !== 6}
                    onClick={handleConfirmSubmit}
                  >
                    {modalBusy ? "Verifying…" : "Disable Authenticator"}
                  </button>
                  <button className="sec-btn w" onClick={closeModal}>
                    Keep it on
                  </button>
                </div>

                <button
                  className="sec-rs"
                  disabled={!canResend || modalBusy || isSendingCode}
                  onClick={() => void requestEmailOtp("Disable Google Authenticator")}
                >
                  <svg className="sec-ring" viewBox="0 0 22 22">
                    <circle className="bgc" cx="11" cy="11" r="9" />
                    <circle
                      className="fgc"
                      cx="11"
                      cy="11"
                      r="9"
                      style={{
                        strokeDashoffset: `${56.55 * (1 - countdown / 60)}`,
                      }}
                    />
                  </svg>
                  <span>{canResend ? "Resend code" : `Resend in ${countdown}s`}</span>
                </button>
              </div>
            ) : (
              <div className="sec-dn">
                <div className="sec-hero">
                  <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                </div>
                <h2>Authenticator disconnected</h2>
                <p className="sec-sub">
                  Google Authenticator has been removed from your account. You can connect it again anytime.
                </p>
                <button className="sec-btn p w" onClick={closeModal}>
                  Done
                </button>
              </div>
            )}
          </section>
        ) : null}

        {/* ========================================================================= */}
        {/* 4. ENABLE 2-STEP VERIFICATION MODAL */}
        {/* ========================================================================= */}
        {activeModal === "enable-2fa" ? (
          <section className={`sec-m ${modalOpen ? "on" : ""}`} role="dialog" aria-modal="true" aria-labelledby="t-enable">
            <div className="sec-top">
              <span className="sp" />
              <button className="sec-x" onClick={closeModal} aria-label="Close">
                <svg className="i" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>

            {!modalDone ? (
              <div className="sec-body">
                <div className="sec-hero">
                  <svg className="i" viewBox="0 0 24 24"><path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4" /></svg>
                </div>

                <h2 id="t-enable">Enable 2-step verification?</h2>
                <p className="sec-sub">
                  Protect your account with an email code whenever you sign in. Enter the code we emailed you to verify.
                </p>

                <div className="sec-chip">
                  <svg className="i" viewBox="0 0 24 24">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-10 6L2 7" />
                  </svg>
                  <span>{maskEmail(email)}</span>
                </div>

                <div className={`sec-st ${statusKind}`} role="status" aria-live="polite">
                  {statusKind === "loading" ? <span className="sec-spin" /> : null}
                  {statusKind === "ok" ? (
                    <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                  ) : null}
                  <span>{statusMessage}</span>
                </div>

                <OtpGroup
                  value={emailOtp}
                  onChange={setEmailOtp}
                  onFull={() => {}}
                  digitsOnly={false}
                  isBad={otpBad}
                  ariaLabel="6-character email code"
                />

                <p className="sec-clipn">
                  <svg className="i" viewBox="0 0 24 24">
                    <rect x="8" y="2" width="8" height="4" rx="1" />
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  </svg>
                  Auto-detects a copied code
                </p>

                <div className="sec-act">
                  <button
                    className="sec-btn p w"
                    disabled={modalBusy || emailOtp.length !== 6}
                    onClick={handleConfirmSubmit}
                  >
                    {modalBusy ? "Verifying…" : "Turn on 2-step verification"}
                  </button>
                  <button className="sec-btn w" onClick={closeModal}>
                    Cancel
                  </button>
                </div>

                <button
                  className="sec-rs"
                  disabled={!canResend || modalBusy || isSendingCode}
                  onClick={() => void requestEmailOtp("Enable 2-Step Verification")}
                >
                  <svg className="sec-ring" viewBox="0 0 22 22">
                    <circle className="bgc" cx="11" cy="11" r="9" />
                    <circle
                      className="fgc"
                      cx="11"
                      cy="11"
                      r="9"
                      style={{
                        strokeDashoffset: `${56.55 * (1 - countdown / 60)}`,
                      }}
                    />
                  </svg>
                  <span>{canResend ? "Resend code" : `Resend in ${countdown}s`}</span>
                </button>
              </div>
            ) : (
              <div className="sec-dn">
                <div className="sec-hero">
                  <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                </div>
                <h2>2-step verification is on</h2>
                <p className="sec-sub">
                  Your account is now protected with 2-step verification. You will receive an email code upon every login.
                </p>
                <button className="sec-btn p w" onClick={closeModal}>
                  Done
                </button>
              </div>
            )}
          </section>
        ) : null}

        {/* ========================================================================= */}
        {/* 5. CONFIRM PASSWORD CHANGE MODAL */}
        {/* ========================================================================= */}
        {activeModal === "change-password" ? (
          <section className={`sec-m ${modalOpen ? "on" : ""}`} role="dialog" aria-modal="true" aria-labelledby="t-pwd">
            <div className="sec-top">
              <span className="sp" />
              <button className="sec-x" onClick={closeModal} aria-label="Close">
                <svg className="i" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="sec-body">
              <div className="sec-hero">
                <svg className="i" viewBox="0 0 24 24"><path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4" /></svg>
              </div>

              <h2 id="t-pwd">Confirm Password Change</h2>
              <p className="sec-sub">
                Enter the 6-character code we emailed you to authorize changing your administrative password.
              </p>

              <div className="sec-chip">
                <svg className="i" viewBox="0 0 24 24">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-10 6L2 7" />
                </svg>
                <span>{maskEmail(email)}</span>
              </div>

              <div className={`sec-st ${statusKind}`} role="status" aria-live="polite">
                {statusKind === "loading" ? <span className="sec-spin" /> : null}
                {statusKind === "ok" ? (
                  <svg className="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
                ) : null}
                <span>{statusMessage}</span>
              </div>

              <OtpGroup
                value={emailOtp}
                onChange={setEmailOtp}
                onFull={() => {}}
                digitsOnly={false}
                isBad={otpBad}
                ariaLabel="6-character email code"
              />

              <p className="sec-clipn">
                <svg className="i" viewBox="0 0 24 24">
                  <rect x="8" y="2" width="8" height="4" rx="1" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                </svg>
                Auto-detects a copied code
              </p>

              <div className="sec-act">
                <button
                  className="sec-btn p w"
                  disabled={modalBusy || emailOtp.length !== 6}
                  onClick={handleConfirmSubmit}
                >
                  {modalBusy ? "Updating password…" : "Update Password"}
                </button>
                <button className="sec-btn w" onClick={closeModal}>
                  Cancel
                </button>
              </div>

              <button
                className="sec-rs"
                disabled={!canResend || modalBusy || isSendingCode}
                onClick={() => void requestEmailOtp("Password Change Verification")}
              >
                <svg className="sec-ring" viewBox="0 0 22 22">
                  <circle className="bgc" cx="11" cy="11" r="9" />
                  <circle
                    className="fgc"
                    cx="11"
                    cy="11"
                    r="9"
                    style={{
                      strokeDashoffset: `${56.55 * (1 - countdown / 60)}`,
                    }}
                  />
                </svg>
                <span>{canResend ? "Resend code" : `Resend in ${countdown}s`}</span>
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
