"use client";

import { useState, useEffect, useRef } from "react";
import { Lock, Mail, ArrowLeft, RotateCw, ShieldCheck, Smartphone, ClipboardCheck, Loader2 } from "lucide-react";
import { adminAuth } from "@/lib/auth";
import { AdminButton, Field } from "./ui";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp";
import { toast } from "sonner";

function maskEmail(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  const visible = local.slice(0, 2);
  const maskedLocal = visible + "*".repeat(Math.max(2, local.length - 2));
  return `${maskedLocal}@${domain}`;
}

export function AdminLogin({ denied, uid }: { denied?: boolean; uid?: string }) {
  const [step, setStep] = useState<"input" | "otp">("input");
  const [mode, setMode] = useState<"otp" | "password">("password");
  const [otpType, setOtpType] = useState<"email" | "totp">("email");
  const [hasTotp, setHasTotp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // 60-second cooldown timer for resending OTP
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [devSimulated, setDevSimulated] = useState(false);

  const lastAutoFilledRef = useRef<string>("");

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === "otp" && otpType === "email" && countdown > 0) {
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
  }, [step, otpType, countdown]);

  // Request 6-character OTP email with INSTANT 0ms transition
  const handleSendOtp = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setMessage("Please enter your administrator email address.");
      return;
    }

    // 1. INSTANTLY open OTP screen without waiting for SMTP (0ms delay!)
    setMaskedEmail(maskEmail(cleanEmail));
    setStep("otp");
    setOtpType("email");
    setOtp("");
    setCountdown(60);
    setCanResend(false);
    setIsSendingCode(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, action: "Administrative Login" }),
      });

      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { error: `Server communication error (${res.status}). Please try again.` };
      }

      if (!res.ok) {
        // If account not found or error, revert back to input step
        setStep("input");
        setMessage(data.error || "Failed to send verification code.");
        toast.error(data.error || "Failed to send code.");
        return;
      }

      setMaskedEmail(data.maskedEmail || maskEmail(cleanEmail));
      setDevSimulated(!!data.simulated);
      toast.success("Verification code sent to your email!");
    } catch (error: any) {
      setStep("input");
      setMessage(error.message || "Failed to send code. Please try again.");
    } finally {
      setIsSendingCode(false);
    }
  };

  // Direct Password sign-in -> Always triggers 2-Step Verification if enabled
  const handlePasswordSubmit = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setMessage("Please enter both email and password.");
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/login-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });

      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { error: `Server communication error (${res.status}). Please try again.` };
      }

      if (!res.ok) {
        throw new Error(data.error || "Login failed.");
      }

      if (data.requires2FA) {
        // Immediately transition to OTP screen!
        setMaskedEmail(data.maskedEmail || maskEmail(cleanEmail));
        setStep("otp");
        setOtpType(data.method === "totp" ? "totp" : "email");
        setHasTotp(!!data.hasTotp);
        setOtp("");
        setCountdown(60);
        setCanResend(false);
        toast.info(data.message || "Password verified! Please enter your verification code.");
      } else if (data.customToken) {
        // Direct login if 2FA was explicitly turned off by admin
        await adminAuth.signInWithCustomToken(data.customToken);
        toast.success("Welcome back! Entering Control Room...");
        window.location.href = "/main/system/dashboard";
      }
    } catch (error: any) {
      setMessage(error.message || "Failed to sign in. Please check your credentials.");
    } finally {
      setBusy(false);
    }
  };

  // Verify the 6-character code (email OTP or Google Authenticator TOTP)
  const handleVerifyOtp = async (codeToVerify?: string) => {
    const code = (codeToVerify ?? otp).trim().toUpperCase();
    if (code.length !== 6) {
      setMessage("Please enter the complete 6-character code.");
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      const endpoint = otpType === "totp" ? "/api/admin/verify-totp" : "/api/admin/verify-otp";
      const payload =
        otpType === "totp"
          ? { email: email.trim(), code }
          : { email: email.trim(), otp: code };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { error: `Server communication error (${res.status}). Please try again.` };
      }

      if (!res.ok) {
        throw new Error(data.error || "Verification failed.");
      }

      // Sign into Firebase Auth using the verified custom token
      await adminAuth.signInWithCustomToken(data.customToken);
      toast.success("Verified successfully! Entering Control Room...");
      window.location.href = "/main/system/dashboard";
    } catch (error: any) {
      setMessage(error.message || "Failed to verify code. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  // AUTO-DETECTOR & CLIPBOARD / URL AUTO-FILL
  useEffect(() => {
    if (step !== "otp") return;

    // 1. Check URL parameters for one-click email auto-verification link
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get("code")?.trim().toUpperCase();
    if (codeParam && /^[A-Z0-9]{6}$/.test(codeParam) && codeParam !== lastAutoFilledRef.current) {
      lastAutoFilledRef.current = codeParam;
      setOtp(codeParam);
      toast.success(`Auto-detected code from URL link: ${codeParam}`);
      void handleVerifyOtp(codeParam);
      return;
    }

    // 2. Clipboard auto-detection on Window Focus or Tab visibility
    const tryReadClipboard = async () => {
      try {
        if (!navigator.clipboard?.readText) return;
        const text = await navigator.clipboard.readText();
        if (!text) return;

        const clean = text.trim();
        // Match 6 alphanumeric characters
        const match = clean.match(/^[A-Za-z0-9]{6}$/) || clean.match(/\b([A-Za-z0-9]{6})\b/);
        if (match) {
          const detected = (match[1] || match[0]).toUpperCase();
          if (detected !== lastAutoFilledRef.current && detected.length === 6) {
            lastAutoFilledRef.current = detected;
            setOtp(detected);
            toast.success(`⚡ Code auto-detected from clipboard: ${detected}`);
            void handleVerifyOtp(detected);
          }
        }
      } catch {
        // Permission not granted or browser focus constraint, safe ignore
      }
    };

    const onFocus = () => void tryReadClipboard();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void tryReadClipboard();
    };

    // 3. Global Paste (Ctrl+V / right click paste anywhere on screen)
    const onPaste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text") || "";
      const clean = text.trim();
      const match = clean.match(/^[A-Za-z0-9]{6}$/) || clean.match(/\b([A-Za-z0-9]{6})\b/);
      if (match) {
        const detected = (match[1] || match[0]).toUpperCase();
        setOtp(detected);
        toast.success(`Pasted verification code: ${detected}`);
        void handleVerifyOtp(detected);
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("paste", onPaste);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("paste", onPaste);
    };
  }, [step, email]);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[var(--bg)] px-4">
      <div className="w-full max-w-sm rounded-[22px] border border-border bg-card p-8 shadow-sm">
        {step === "input" ? (
          <>
            <span className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-border bg-secondary text-foreground">
              {mode === "password" ? <Lock className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
            </span>
            <h1 className="mt-5 text-xl font-bold font-display text-foreground">
              Administrative Access
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "password"
                ? "Sign in with password (protected by 2-Step Verification)."
                : "Sign in directly with a 6-character email code."}
            </p>

            {denied ? (
              <div className="mt-4 rounded-[12px] border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                <p>Access denied. This account is not authorised as an administrator.</p>
              </div>
            ) : null}

            <form
              className="mt-6 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (mode === "password") {
                  void handlePasswordSubmit();
                } else {
                  void handleSendOtp();
                }
              }}
            >
              <Field
                label="Admin Email"
                value={email}
                onChange={setEmail}
                type="email"
                placeholder="admin@diu.edu.bd"
              />

              {mode === "password" ? (
                <Field
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  type="password"
                  placeholder="••••••••••••"
                />
              ) : null}

              {message ? (
                <p
                  role="alert"
                  className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
                >
                  {message}
                </p>
              ) : null}

              <AdminButton type="submit" disabled={busy} className="w-full">
                {busy
                  ? "Verifying..."
                  : mode === "password"
                  ? "Sign In with Password"
                  : "Send 6-Character Code"}
              </AdminButton>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "password" ? "otp" : "password");
                    setMessage(null);
                  }}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  {mode === "password"
                    ? "Or sign in with 6-character email code instead"
                    : "Or sign in with password instead"}
                </button>
              </div>
            </form>

            {denied ? (
              <button
                onClick={() => adminAuth.signOut()}
                className="mt-4 block text-xs font-semibold text-primary cursor-pointer"
              >
                Sign out
              </button>
            ) : null}
          </>
        ) : (
          /* STEP 2: 6-CHARACTER 2-STEP VERIFICATION */
          <>
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep("input");
                  setMessage(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change Email
              </button>
            </div>

            <h1 className="mt-5 text-xl font-bold font-display text-foreground">
              {otpType === "totp" ? "Authenticator Code" : "Enter Verification Code"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {otpType === "totp" ? (
                "Open Google Authenticator on your phone and enter the 6-digit code."
              ) : (
                <>
                  We sent a 6-character code to{" "}
                  <strong className="text-foreground font-semibold">{maskedEmail}</strong>
                </>
              )}
            </p>

            {/* In-flight sending indicator or auto-detect info pill */}
            {isSendingCode ? (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                <span>Sending verification code to your inbox...</span>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-border/80 bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
                <ClipboardCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>Copy code from email & switch back — website will <strong>auto-fill</strong>!</span>
              </div>
            )}

            {devSimulated ? (
              <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-400">
                ⚡ <strong>Dev Notice:</strong> SMTP credentials not configured yet. The 6-character code has been logged to your server terminal!
              </div>
            ) : null}

            <div className="mt-5 space-y-5">
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={otp}
                  onChange={(val) => {
                    const upper = val.toUpperCase();
                    setOtp(upper);
                    if (upper.length === 6) {
                      void handleVerifyOtp(upper);
                    }
                  }}
                  pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
                  autoFocus
                >
                  <InputOTPGroup className="gap-2 justify-center">
                    <InputOTPSlot index={0} className="w-10 h-12 text-lg font-bold font-mono uppercase rounded-[10px] border border-border bg-background" />
                    <InputOTPSlot index={1} className="w-10 h-12 text-lg font-bold font-mono uppercase rounded-[10px] border border-border bg-background" />
                    <InputOTPSlot index={2} className="w-10 h-12 text-lg font-bold font-mono uppercase rounded-[10px] border border-border bg-background" />
                    <InputOTPSlot index={3} className="w-10 h-12 text-lg font-bold font-mono uppercase rounded-[10px] border border-border bg-background" />
                    <InputOTPSlot index={4} className="w-10 h-12 text-lg font-bold font-mono uppercase rounded-[10px] border border-border bg-background" />
                    <InputOTPSlot index={5} className="w-10 h-12 text-lg font-bold font-mono uppercase rounded-[10px] border border-border bg-background" />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              {message ? (
                <p
                  role="alert"
                  className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive text-center"
                >
                  {message}
                </p>
              ) : null}

              <AdminButton
                type="button"
                onClick={() => void handleVerifyOtp()}
                disabled={busy || otp.length !== 6}
                className="w-full"
              >
                {busy ? "Verifying code..." : "Verify & Enter Control Room"}
              </AdminButton>

              {/* Resend / Switch Method */}
              <div className="space-y-2 pt-1 text-xs">
                {otpType === "email" ? (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Didn't receive the email?</span>
                    <button
                      type="button"
                      onClick={() => void handleSendOtp()}
                      disabled={!canResend || busy}
                      className={`inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer ${
                        canResend && !busy
                          ? "text-foreground hover:underline"
                          : "text-muted-foreground/60 cursor-not-allowed"
                      }`}
                    >
                      <RotateCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} />
                      {canResend ? "Resend Code" : `Resend in ${countdown}s`}
                    </button>
                  </div>
                ) : null}

                {hasTotp ? (
                  <div className="pt-2 text-center border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => {
                        setOtpType(otpType === "email" ? "totp" : "email");
                        setOtp("");
                        setMessage(null);
                        if (otpType === "totp") {
                          void handleSendOtp();
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {otpType === "email" ? (
                        <>
                          <Smartphone className="h-3.5 w-3.5" /> Use Google Authenticator instead
                        </>
                      ) : (
                        <>
                          <Mail className="h-3.5 w-3.5" /> Send code to email instead
                        </>
                      )}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
