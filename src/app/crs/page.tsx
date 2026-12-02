"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDepartments } from "@/lib/db";
import { auth, db } from "@/lib/firebase";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { ref, push, serverTimestamp, onValue, get } from "firebase/database";
import { toast } from "sonner";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { SiteFooter } from "@/components/SiteFooter";
import "./crs.css";

type ViewStep = "intro" | "login" | "denied" | "f1" | "f2" | "f3" | "done";

type CrIconName =
  | "bk9"
  | "users"
  | "arr"
  | "sp9"
  | "ca9"
  | "cl9"
  | "mg9"
  | "ck9"
  | "chev"
  | "sw9"
  | "wn9"
  | "ed9";

function CrIcon({ name }: { name: CrIconName }) {
  switch (name) {
    case "bk9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      );
    case "users":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2 21a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" />
        </svg>
      );
    case "arr":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case "sp9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 3-1.9 5.8L4 10l6.1 1.2L12 17l1.9-5.8L20 10l-6.1-1.2zM5 3v4M3 5h4M19 17v4M17 19h4" />
        </svg>
      );
    case "ca9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4" />
        </svg>
      );
    case "cl9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
      );
    case "mg9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m3 11 18-5v12L3 14zM11.6 16.8a3 3 0 1 1-5.8-1.6" />
        </svg>
      );
    case "ck9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
    case "chev":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "sw9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" />
        </svg>
      );
    case "wn9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" />
        </svg>
      );
    case "ed9":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
        </svg>
      );
  }
}

const DRAFT_KEY = "diusync-cr-draft";

const FALLBACK_DEPTS = [
  { id: "swe", name: "Software Engineering (SWE)" },
  { id: "cse", name: "Computer Science and Engineering (CSE)" },
  { id: "eee", name: "Electrical and Electronic Engineering (EEE)" },
  { id: "fnb", name: "Finance and Banking (FNB)" },
  { id: "thm", name: "Tourism & Hospitality Management (THM)" },
];

interface DraftState {
  name: string;
  sid: string;
  email: string;
  phone: string;
  wa: string;
  same: boolean;
  tg: string;
  social: string;
  deptId: string;
  batch: string;
  sec: string;
  ok: boolean;
}

const INITIAL_DRAFT: DraftState = {
  name: "",
  sid: "",
  email: "",
  phone: "",
  wa: "",
  same: true,
  tg: "",
  social: "",
  deptId: "",
  batch: "",
  sec: "",
  ok: false,
};

function isDiuEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.)?diu\.edu\.bd$/.test(clean);
}

function getDigits(v: string): string {
  return v
    .split("")
    .filter((c) => c >= "0" && c <= "9")
    .join("");
}

function sidFmt(v: string): string {
  const d = getDigits(v);
  return d.length >= 8
    ? `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5, 9)}`
    : v.trim();
}

function phoneOk(v: string): boolean {
  const d = getDigits(v);
  return d.length === 11 && d.slice(0, 2) === "01";
}

export default function CRSPage() {
  const router = useRouter();
  const { departments } = useDepartments();
  const deptOptions =
    departments && departments.length > 0
      ? departments.map((d) => ({ id: d.id, name: d.name }))
      : FALLBACK_DEPTS;

  const [view, setView] = useState<ViewStep>("intro");
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [existingRequest, setExistingRequest] = useState<any>(null);
  const [deniedEmail, setDeniedEmail] = useState("");
  const [notCrPopupOpen, setNotCrPopupOpen] = useState(false);
  const [notCrEmail, setNotCrEmail] = useState("");
  const [refCode, setRefCode] = useState("");

  const [draft, setDraft] = useState<DraftState>(INITIAL_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastOn(false);
    }, 2600);
  }, []);

  // Load saved localStorage draft once
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setDraft((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {
      // Ignore invalid draft
    }
  }, []);

  // Ensure default deptId is set once departments resolve
  useEffect(() => {
    if (!draft.deptId && deptOptions.length > 0) {
      setDraft((prev) => ({ ...prev, deptId: deptOptions[0].id }));
    }
  }, [deptOptions, draft.deptId]);

  const updateDraft = useCallback((patch: Partial<DraftState>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    let unsubscribeDb: (() => void) | undefined;
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (unsubscribeDb) {
        unsubscribeDb();
        unsubscribeDb = undefined;
      }
      setUser(currentUser);
      if (currentUser && isDiuEmail(currentUser.email)) {
        // Pre-fill DIU email into draft if blank
        setDraft((prev) =>
          !prev.email && currentUser.email
            ? { ...prev, email: currentUser.email.toLowerCase() }
            : prev
        );

        const requestsRef = ref(db, "crRequests");
        unsubscribeDb = onValue(
          requestsRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const data = snapshot.val();
              const entries = Object.entries(data) as [string, any][];
              const match = entries.find(
                ([, r]) =>
                  (r?.userEmail || r?.email || "").toLowerCase() ===
                  (currentUser.email || "").toLowerCase()
              );
              if (match) {
                const [reqKey, myReq] = match;
                setExistingRequest({ ...myReq, id: reqKey });
                if (myReq.status === "pending") {
                  setRefCode(
                    myReq.reference ||
                      `CR-${reqKey.slice(-6).toUpperCase()}`
                  );
                  setDraft((prev) => ({
                    ...prev,
                    name: prev.name || myReq.userName || "",
                    email: prev.email || myReq.userEmail || "",
                    sid: prev.sid || myReq.studentId || "",
                    phone: prev.phone || myReq.personalPhone || "",
                    wa: prev.wa || myReq.personalWhatsapp || "",
                    tg: prev.tg || myReq.telegramNumber || "",
                    social: prev.social || myReq.facebookId || "",
                    deptId: prev.deptId || myReq.department || "",
                    batch: prev.batch || myReq.batch || "",
                    sec: prev.sec || myReq.section || "",
                  }));
                  setView((prev) =>
                    prev === "intro" || prev === "login" ? "done" : prev
                  );
                }
              } else {
                setExistingRequest(null);
              }
            } else {
              setExistingRequest(null);
            }
            setAuthReady(true);
          },
          (err) => {
            console.warn("CRS page crRequests listener error:", err);
            setAuthReady(true);
          }
        );
      } else {
        setExistingRequest(null);
        setAuthReady(true);
      }
    });
    return () => {
      unsubscribeAuth();
      if (unsubscribeDb) unsubscribeDb();
    };
  }, []);

  const diuUser = user && isDiuEmail(user.email) ? user : null;
  const isApproved =
    existingRequest?.status === "approved" && Boolean(diuUser);

  const handleLogin = async () => {
    try {
      setLoading(true);
      setDeniedEmail("");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const res = await signInWithPopup(auth, provider);

      if (!isDiuEmail(res.user.email)) {
        const rejectedEmail = res.user.email || "";
        await signOut(auth).catch(() => {});
        setUser(null);
        setExistingRequest(null);
        setDeniedEmail(rejectedEmail);
        setView("denied");
        showToast("Access denied: Only official @diu.edu.bd emails allowed.");
        return;
      }

      try {
        const banSnap = await get(ref(db, `banned_users/${res.user.uid}`));
        if (
          banSnap.exists() &&
          (banSnap.val()?.banned === true || banSnap.val()?.status === "banned")
        ) {
          await signOut(auth);
          sessionStorage.setItem("account_restricted", "true");
          window.dispatchEvent(
            new CustomEvent("diu:account-restricted", {
              detail: { email: res.user.email },
            })
          );
          return;
        }
      } catch {
        // Safe ignore if banned_users check fails
      }

      if (res.user.email) {
        updateDraft({ email: res.user.email.toLowerCase() });
      }

      const snapshot = await get(ref(db, "crRequests"));
      if (snapshot.exists()) {
        const entries = Object.entries(snapshot.val()) as [string, any][];
        const match = entries.find(
          ([, r]) =>
            (r?.userEmail || r?.email || "").toLowerCase() ===
            (res.user.email || "").toLowerCase()
        );
        if (match) {
          const [reqKey, myReq] = match;
          setExistingRequest({ ...myReq, id: reqKey });
          if (myReq.status === "approved") {
            const firstName =
              (myReq.userName || myReq.name || res.user.displayName || "CR")
                .split(" ")[0];
            toast.success(`Welcome back, ${firstName}!`);
            showToast(`Welcome back, ${firstName}!`);
            return;
          } else if (myReq.status === "pending") {
            setRefCode(
              myReq.reference || `CR-${reqKey.slice(-6).toUpperCase()}`
            );
            toast.info("Your CR application is currently under review.");
            setView("done");
            return;
          }
        }
      }

      setNotCrEmail(res.user.email || "");
      setNotCrPopupOpen(true);
    } catch (error) {
      console.error("Login failed:", error);
      showToast(
        getFriendlyErrorMessage(
          error,
          "Sign-in was not completed. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleContinueFromIntro = () => {
    if (isApproved) {
      router.push("/profile");
      return;
    }
    if (existingRequest?.status === "pending" && diuUser) {
      setView("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (diuUser) {
      setView("f1");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setView("login");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const validateF1 = (): boolean => {
    const n = draft.name.trim();
    const sid = draft.sid.trim();
    const em = draft.email.trim().toLowerCase();
    const ph = draft.phone.trim();
    const wa = draft.wa.trim();
    const tg = draft.tg.trim();
    const so = draft.social.trim();

    const nextErr: Record<string, string> = {};
    if (n.split(" ").filter(Boolean).length < 2) {
      nextErr.cxn = "Enter your full name.";
    }
    if (getDigits(sid).length < 8 || getDigits(sid).length > 10) {
      nextErr.cxi = "Enter a valid student ID, e.g. 232-35-001.";
    }
    if (!isDiuEmail(em) || em.length < 14) {
      nextErr.cxe = "Use your official @diu.edu.bd email.";
    }
    if (!phoneOk(ph)) {
      nextErr.cxp = "Enter an 11-digit Bangladeshi number starting with 01.";
    }
    if (!draft.same && !phoneOk(wa)) {
      nextErr.cxw = "Enter a valid WhatsApp number.";
    }
    if (tg && !phoneOk(tg) && !/^@[a-zA-Z0-9_]{5,}$/.test(tg)) {
      nextErr.cxt = "Enter an 11-digit number (01...) or @username.";
    }
    if (
      so.indexOf(".") < 3 ||
      (so.indexOf("http") !== 0 &&
        so.indexOf("facebook") < 0 &&
        so.indexOf("linkedin") < 0)
    ) {
      nextErr.cxl = "Add a link to your Facebook or LinkedIn profile.";
    }

    setErrors(nextErr);
    const firstKey = Object.keys(nextErr)[0];
    if (firstKey) {
      document.getElementById(firstKey)?.focus();
      return false;
    }

    updateDraft({
      name: n,
      sid: sidFmt(sid),
      email: em,
      phone: ph,
      wa,
      tg,
      social: so,
    });
    return true;
  };

  const validateF2 = (): boolean => {
    const b = draft.batch.trim();
    const s = draft.sec.trim();

    const nextErr: Record<string, string> = {};
    if (getDigits(b).length < 1 || getDigits(b).length > 3) {
      nextErr.cxb = "Enter your batch number, e.g. 48.";
    }
    if (!s || s.length > 6) {
      nextErr.cxc = "Enter your section, e.g. K or ST-A.";
    }
    if (!draft.ok) {
      nextErr.cxa = "Please confirm to continue.";
    }

    setErrors(nextErr);
    const firstKey = Object.keys(nextErr)[0];
    if (firstKey) {
      document.getElementById(firstKey)?.focus();
      return false;
    }

    updateDraft({
      batch: getDigits(b),
      sec: s,
      ok: true,
    });
    return true;
  };

  const handleGo = (to: ViewStep) => {
    if (view === "f1" && to === "f2" && !validateF1()) return;
    if (view === "f2" && to === "f3" && !validateF2()) return;
    setErrors({});
    setView(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    if (!user || !isDiuEmail(user.email) || !isDiuEmail(draft.email)) {
      const rejectedEmail = user?.email || draft.email || "";
      await signOut(auth).catch(() => {});
      setUser(null);
      setExistingRequest(null);
      setDeniedEmail(rejectedEmail);
      setView("denied");
      showToast("Access denied: Only official @diu.edu.bd emails allowed.");
      return;
    }

    try {
      setSubmitting(true);
      const generatedRef = `CR-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      const selectedDeptId = currentDeptId;
      const requestsRef = ref(db, "crRequests");
      await push(requestsRef, {
        userId: user.uid,
        userName: draft.name || user.displayName || "",
        userEmail: user.email,
        userPhoto: user.photoURL || null,
        studentId: draft.sid,
        personalPhone: draft.phone,
        personalWhatsapp: draft.same ? draft.phone : draft.wa,
        telegramNumber: draft.tg.trim(),
        facebookId: draft.social,
        department: selectedDeptId,
        batch: draft.batch,
        section: draft.sec.toUpperCase(),
        reference: generatedRef,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      setRefCode(generatedRef);
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }
      setView("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Failed to submit CR request:", error);
      showToast("Could not submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Stepper active index matching diu-sync-cr-access.html
  const activeStepIndex = isApproved
    ? 2
    : view === "done" || (existingRequest?.status === "pending" && diuUser)
      ? 1
      : 0;

  const sidDigits = getDigits(draft.sid);
  const suggestedEmail =
    sidDigits.length >= 8 && !draft.email.trim()
      ? `${sidFmt(draft.sid)}@diu.edu.bd`
      : "";

  const selectedDeptOption =
    deptOptions.find((d) => d.id === draft.deptId) || deptOptions[0];
  const currentDeptId = selectedDeptOption?.id || "swe";
  const currentDeptName = selectedDeptOption?.name || draft.deptId;

  return (
    <div className="crs-page min-h-screen w-full flex flex-col">
      <main id="top" className="flex-1 w-full pb-20">
        <div className="w">
          <div className="cx-top">
            <Link className="cx-l" href="/">
              <CrIcon name="bk9" />
              Back to home
            </Link>
            <div className="cx-top-r">
              <Link className="cx-l" href="/cr-info">
                <CrIcon name="users" />
                CR directory
                <CrIcon name="arr" />
              </Link>
            </div>
          </div>

          <div className="cx-lay">
            {/* LEFT COLUMN */}
            <div className="cx-h">
              <span className="cx-ic">
                <CrIcon name="sp9" />
              </span>
              <h1>
                Get CR <mark>access</mark>
              </h1>
              <p className="cx-ld">
                Unlock powerful section management and announcement tools for
                your batch.
              </p>

              {!diuUser && (
                <div className="cx-h-cta">
                  <button
                    type="button"
                    className="cx-hero-login"
                    disabled={loading}
                    onClick={handleLogin}
                  >
                    <CrIcon name="sp9" />
                    <span>{loading ? "Signing in..." : "CR Login"}</span>
                    <CrIcon name="arr" />
                  </button>
                  <span className="cx-h-hint">
                    Already verified? Sign in directly
                  </span>
                </div>
              )}

              <div className="cx-fe">
                <div
                  className="cx-f"
                  style={{ "--k": "#2563eb" } as React.CSSProperties}
                >
                  <span className="ic">
                    <CrIcon name="ca9" />
                  </span>
                  <div>
                    <b>Manage class updates</b>
                    <p>Cancel, reschedule, or add makeup classes instantly.</p>
                  </div>
                </div>

                <div
                  className="cx-f"
                  style={{ "--k": "#a855f7" } as React.CSSProperties}
                >
                  <span className="ic">
                    <CrIcon name="cl9" />
                  </span>
                  <div>
                    <b>Add exams &amp; deadlines</b>
                    <p>Post upcoming lab evaluations, exams, and quiz dates.</p>
                  </div>
                </div>

                <div
                  className="cx-f"
                  style={{ "--k": "#6366f1" } as React.CSSProperties}
                >
                  <span className="ic">
                    <CrIcon name="mg9" />
                  </span>
                  <div>
                    <b>Send announcements</b>
                    <p>Broadcast important notices to your entire section.</p>
                  </div>
                </div>
              </div>

              <div className="cx-sp" id="sp" aria-label="Progress">
                {["Submit", "Verification", "Activated"].map((label, i) => {
                  const stateCls =
                    i < activeStepIndex
                      ? "dn"
                      : i === activeStepIndex
                        ? isApproved && i === 2
                          ? "dn"
                          : "on"
                        : "";
                  return (
                    <React.Fragment key={label}>
                      <span className={`cx-s ${stateCls}`}>
                        <i>
                          {i < activeStepIndex || (isApproved && i === 2) ? (
                            <CrIcon name="ck9" />
                          ) : (
                            i + 1
                          )}
                        </i>
                        {label}
                      </span>
                      {i < 2 && (
                        <span className="cx-ar">
                          <CrIcon name="chev" />
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: DYNAMIC FLOW CARD */}
            <div className="cx-c" id="cd">
              {!authReady ? (
                <div className="cx-dn">
                  <p>Checking CR verification status...</p>
                </div>
              ) : isApproved ? (
                <div className="cx-dn">
                  <div className="ck">
                    <CrIcon name="ck9" />
                  </div>
                  <h2>CR access active</h2>
                  <p>
                    Welcome back! Your account (
                    {existingRequest?.userEmail ||
                      existingRequest?.email ||
                      diuUser?.email}
                    ) is verified as an official Class Representative.
                  </p>
                  {(existingRequest?.department ||
                    existingRequest?.batch ||
                    existingRequest?.section) && (
                    <span className="rf">
                      {(existingRequest.department || "").toUpperCase()} &middot;
                      Batch {existingRequest.batch || "—"} &middot; Section{" "}
                      {existingRequest.section || "—"}
                    </span>
                  )}
                  <div className="cx-ro" style={{ marginTop: "26px" }}>
                    <Link className="cx-go sec" href="/academic">
                      Notice board
                    </Link>
                    <Link className="cx-go" href="/profile">
                      Open profile
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {view === "intro" && (
                    <>
                      <h2>CR application</h2>
                      <p className="lead">
                        Submit your university identity and section details to
                        get verified as an official Class Representative.
                      </p>

                      {diuUser ? (
                        <div className="cx-ac">
                          <span className="av">
                            {diuUser.photoURL ? (
                              <img
                                src={diuUser.photoURL}
                                alt={diuUser.displayName || "User"}
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              (diuUser.email || "U").charAt(0).toUpperCase()
                            )}
                          </span>
                          <div>
                            <b>Signed in</b>
                            <small>{diuUser.email}</small>
                          </div>
                          <button
                            type="button"
                            id="swb"
                            disabled={loading}
                            onClick={handleLogin}
                          >
                            <CrIcon name="sw9" />
                            Switch
                          </button>
                        </div>
                      ) : (
                        <div className="cx-ac">
                          <span className="av">D</span>
                          <div>
                            <b>DIU email required</b>
                            <small>Sign in with @diu.edu.bd account</small>
                          </div>
                          <button
                            type="button"
                            id="swb"
                            disabled={loading}
                            onClick={handleLogin}
                          >
                            <CrIcon name="sw9" />
                            {loading ? "Wait..." : "Sign in"}
                          </button>
                        </div>
                      )}

                      <div className="cx-bf">
                        <small>Before you continue</small>
                        <ol>
                          <li>
                            <span>
                              Official DIU email address (e.g.{" "}
                              <code>232-35-001@diu.edu.bd</code>)
                            </span>
                          </li>
                          <li>
                            <span>
                              Verifiable student ID, phone, WhatsApp &amp;
                              social links
                            </span>
                          </li>
                          <li>
                            <span>
                              Your assigned department, batch &amp; section
                            </span>
                          </li>
                        </ol>
                      </div>

                      <div className="cx-wr">
                        <CrIcon name="wn9" />
                        <span>
                          CR access is strictly for officially elected CRs.
                          Misuse may result in an account ban.
                        </span>
                      </div>

                      <button
                        type="button"
                        className="cx-go"
                        disabled={loading}
                        onClick={diuUser ? handleContinueFromIntro : handleLogin}
                      >
                        <CrIcon name="sp9" />
                        {diuUser
                          ? "Continue CR application"
                          : loading
                            ? "Signing in..."
                            : "Login with DIU email"}
                      </button>
                    </>
                  )}

                  {view === "login" && (
                    <>
                      <h2>Sign in required</h2>
                      <p className="lead">
                        Please sign in with your official DIU university email
                        to continue.
                      </p>

                      <div className="cx-bf">
                        <small>DIU email policy</small>
                        <ol>
                          <li>
                            <span>
                              Only official university email addresses (e.g.{" "}
                              <code>232-35-001@diu.edu.bd</code>) are accepted
                            </span>
                          </li>
                          <li>
                            <span>
                              Personal emails such as Gmail or Yahoo will be
                              denied access
                            </span>
                          </li>
                        </ol>
                      </div>

                      <div className="cx-wr">
                        <CrIcon name="wn9" />
                        <span>
                          Attempting to log in with a non-DIU email will trigger
                          Access Denied.
                        </span>
                      </div>

                      <div className="cx-ro" style={{ marginTop: "18px" }}>
                        <button
                          type="button"
                          className="cx-go sec"
                          onClick={() => handleGo("intro")}
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          className="cx-go"
                          disabled={loading}
                          onClick={handleLogin}
                        >
                          <CrIcon name="sp9" />
                          {loading ? "Signing in..." : "Google sign in"}
                        </button>
                      </div>
                    </>
                  )}

                  {view === "denied" && (
                    <div className="cx-dn">
                      <div className="ck den">
                        <CrIcon name="wn9" />
                      </div>
                      <h2>Access denied</h2>
                      <p>
                        Only official DIU institutional emails (e.g.
                        232-35-001@diu.edu.bd) are allowed for CR access.
                        Personal emails are blocked.
                      </p>
                      {deniedEmail && <span className="rf">{deniedEmail}</span>}
                      <div className="cx-ro" style={{ marginTop: "26px" }}>
                        <button
                          type="button"
                          className="cx-go sec"
                          onClick={() => handleGo("intro")}
                        >
                          Back to start
                        </button>
                        <button
                          type="button"
                          className="cx-go"
                          disabled={loading}
                          onClick={handleLogin}
                        >
                          <CrIcon name="sw9" />
                          {loading ? "Signing in..." : "Try DIU email"}
                        </button>
                      </div>
                    </div>
                  )}

                  {view === "f1" && (
                    <>
                      <h2>Your identity</h2>
                      <p className="lead">
                        We use these details to verify you with your department.
                      </p>
                      <div className="cx-pg">Step 1 of 3 &middot; Identity</div>
                      <div className="cx-pb">
                        <i className="on" />
                        <i />
                        <i />
                      </div>

                      <div className="cx-fg">
                        <label htmlFor="cxn">
                          Full name <b>*</b>
                        </label>
                        <input
                          className="cx-in"
                          id="cxn"
                          value={draft.name}
                          placeholder="As it appears on your student ID"
                          autoComplete="off"
                          onChange={(e) => {
                            updateDraft({ name: e.target.value });
                            if (errors.cxn)
                              setErrors((prev) => ({ ...prev, cxn: "" }));
                          }}
                          aria-invalid={errors.cxn ? "true" : undefined}
                        />
                        <p className="cx-er" id="e-cxn" hidden={!errors.cxn}>
                          {errors.cxn}
                        </p>
                      </div>

                      <div className="cx-fl">
                        <div className="cx-fg">
                          <label htmlFor="cxi">
                            Student ID <b>*</b>
                          </label>
                          <input
                            className="cx-in"
                            id="cxi"
                            value={draft.sid}
                            placeholder="e.g. 232-35-001"
                            autoComplete="off"
                            onChange={(e) => {
                              updateDraft({ sid: e.target.value });
                              if (errors.cxi)
                                setErrors((prev) => ({ ...prev, cxi: "" }));
                            }}
                            aria-invalid={errors.cxi ? "true" : undefined}
                          />
                          <p className="cx-er" id="e-cxi" hidden={!errors.cxi}>
                            {errors.cxi}
                          </p>
                        </div>

                        <div className="cx-fg">
                          <label htmlFor="cxe">
                            Official DIU email <b>*</b>
                          </label>
                          <input
                            className="cx-in"
                            id="cxe"
                            value={draft.email}
                            placeholder="id@diu.edu.bd"
                            autoComplete="off"
                            onChange={(e) => {
                              updateDraft({ email: e.target.value });
                              if (errors.cxe)
                                setErrors((prev) => ({ ...prev, cxe: "" }));
                            }}
                            aria-invalid={errors.cxe ? "true" : undefined}
                          />
                          <p className="cx-er" id="e-cxe" hidden={!errors.cxe}>
                            {errors.cxe}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="cx-sg"
                        id="sgb"
                        hidden={!suggestedEmail}
                        onClick={() => {
                          updateDraft({ email: suggestedEmail });
                          setErrors((prev) => ({ ...prev, cxe: "" }));
                        }}
                      >
                        Use {suggestedEmail}
                      </button>

                      <div className="cx-fl">
                        <div className="cx-fg">
                          <label htmlFor="cxp">
                            Phone <b>*</b>
                          </label>
                          <input
                            className="cx-in"
                            id="cxp"
                            value={draft.phone}
                            placeholder="01XXXXXXXXX"
                            autoComplete="off"
                            onChange={(e) => {
                              updateDraft({ phone: e.target.value });
                              if (errors.cxp)
                                setErrors((prev) => ({ ...prev, cxp: "" }));
                            }}
                            aria-invalid={errors.cxp ? "true" : undefined}
                          />
                          <p className="cx-er" id="e-cxp" hidden={!errors.cxp}>
                            {errors.cxp}
                          </p>
                        </div>

                        <div id="cxwr" hidden={draft.same}>
                          <div className="cx-fg">
                            <label htmlFor="cxw">
                              WhatsApp <b>*</b>
                            </label>
                            <input
                              className="cx-in"
                              id="cxw"
                              value={draft.wa}
                              placeholder="01XXXXXXXXX"
                              autoComplete="off"
                              onChange={(e) => {
                                updateDraft({ wa: e.target.value });
                                if (errors.cxw)
                                  setErrors((prev) => ({ ...prev, cxw: "" }));
                              }}
                              aria-invalid={errors.cxw ? "true" : undefined}
                            />
                            <p className="cx-er" id="e-cxw" hidden={!errors.cxw}>
                              {errors.cxw}
                            </p>
                          </div>
                        </div>
                      </div>

                      <label className="cx-ck">
                        <input
                          type="checkbox"
                          id="cxs"
                          checked={draft.same}
                          onChange={(e) =>
                            updateDraft({ same: e.target.checked })
                          }
                        />
                        <i>
                          <CrIcon name="ck9" />
                        </i>
                        My WhatsApp number is the same as my phone
                      </label>

                      <div className="cx-fg">
                        <label htmlFor="cxt">
                          Telegram number <span>(optional)</span>
                        </label>
                        <input
                          className="cx-in"
                          id="cxt"
                          value={draft.tg}
                          placeholder="01XXXXXXXXX or @username"
                          autoComplete="off"
                          onChange={(e) => {
                            updateDraft({ tg: e.target.value });
                            if (errors.cxt)
                              setErrors((prev) => ({ ...prev, cxt: "" }));
                          }}
                          aria-invalid={errors.cxt ? "true" : undefined}
                        />
                        <p className="cx-er" id="e-cxt" hidden={!errors.cxt}>
                          {errors.cxt}
                        </p>
                      </div>

                      <div className="cx-fg">
                        <label htmlFor="cxl">
                          Facebook or social profile link <b>*</b>
                        </label>
                        <input
                          className="cx-in"
                          id="cxl"
                          value={draft.social}
                          placeholder="https://facebook.com/yourname"
                          autoComplete="off"
                          onChange={(e) => {
                            updateDraft({ social: e.target.value });
                            if (errors.cxl)
                              setErrors((prev) => ({ ...prev, cxl: "" }));
                          }}
                          aria-invalid={errors.cxl ? "true" : undefined}
                        />
                        <p className="cx-er" id="e-cxl" hidden={!errors.cxl}>
                          {errors.cxl}
                        </p>
                      </div>

                      <div className="cx-ro">
                        <button
                          type="button"
                          className="cx-go sec"
                          onClick={() => handleGo("intro")}
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          className="cx-go"
                          onClick={() => handleGo("f2")}
                        >
                          Next
                        </button>
                      </div>
                    </>
                  )}

                  {view === "f2" && (
                    <>
                      <h2>Your section</h2>
                      <p className="lead">
                        Tell us which section you represent.
                      </p>
                      <div className="cx-pg">Step 2 of 3 &middot; Section</div>
                      <div className="cx-pb">
                        <i className="on" />
                        <i className="on" />
                        <i />
                      </div>

                      <div className="cx-fg">
                        <label htmlFor="cxd">
                          Department <b>*</b>
                        </label>
                        <div className="cx-sw">
                          <select
                            className="cx-sl"
                            id="cxd"
                            value={currentDeptId}
                            onChange={(e) =>
                              updateDraft({ deptId: e.target.value })
                            }
                          >
                            {deptOptions.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                          <CrIcon name="chev" />
                        </div>
                      </div>

                      <div className="cx-fl">
                        <div className="cx-fg">
                          <label htmlFor="cxb">
                            Batch <b>*</b>
                          </label>
                          <input
                            className="cx-in"
                            id="cxb"
                            value={draft.batch}
                            placeholder="e.g. 48"
                            autoComplete="off"
                            onChange={(e) => {
                              updateDraft({ batch: e.target.value });
                              if (errors.cxb)
                                setErrors((prev) => ({ ...prev, cxb: "" }));
                            }}
                            aria-invalid={errors.cxb ? "true" : undefined}
                          />
                          <p className="cx-er" id="e-cxb" hidden={!errors.cxb}>
                            {errors.cxb}
                          </p>
                        </div>

                        <div className="cx-fg">
                          <label htmlFor="cxc">
                            Section <b>*</b>
                          </label>
                          <input
                            className="cx-in"
                            id="cxc"
                            value={draft.sec}
                            placeholder="e.g. K or ST-A"
                            autoComplete="off"
                            onChange={(e) => {
                              updateDraft({ sec: e.target.value });
                              if (errors.cxc)
                                setErrors((prev) => ({ ...prev, cxc: "" }));
                            }}
                            aria-invalid={errors.cxc ? "true" : undefined}
                          />
                          <p className="cx-er" id="e-cxc" hidden={!errors.cxc}>
                            {errors.cxc}
                          </p>
                        </div>
                      </div>

                      <label className="cx-ck">
                        <input
                          type="checkbox"
                          id="cxa"
                          checked={draft.ok}
                          onChange={(e) => {
                            updateDraft({ ok: e.target.checked });
                            if (errors.cxa)
                              setErrors((prev) => ({ ...prev, cxa: "" }));
                          }}
                        />
                        <i>
                          <CrIcon name="ck9" />
                        </i>
                        I confirm that I am an officially elected CR for this
                        section and understand that misuse can lead to an
                        account ban.
                      </label>
                      <p className="cx-er" id="e-cxa" hidden={!errors.cxa}>
                        {errors.cxa}
                      </p>

                      <div className="cx-ro">
                        <button
                          type="button"
                          className="cx-go sec"
                          onClick={() => handleGo("f1")}
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          className="cx-go"
                          onClick={() => handleGo("f3")}
                        >
                          Review
                        </button>
                      </div>
                    </>
                  )}

                  {view === "f3" && (
                    <>
                      <h2>Review &amp; submit</h2>
                      <p className="lead">
                        Check everything once. Our team verifies it with your
                        department.
                      </p>
                      <div className="cx-pg">Step 3 of 3 &middot; Review</div>
                      <div className="cx-pb">
                        <i className="on" />
                        <i className="on" />
                        <i className="on" />
                      </div>

                      <div className="cx-rv">
                        <div className="hd">
                          Identity
                          <button type="button" onClick={() => handleGo("f1")}>
                            <CrIcon name="ed9" />
                            Edit
                          </button>
                        </div>
                        <div>
                          <small>Name</small>
                          <b>{draft.name}</b>
                        </div>
                        <div>
                          <small>Student ID</small>
                          <b>{draft.sid}</b>
                        </div>
                        <div>
                          <small>DIU email</small>
                          <b>{draft.email}</b>
                        </div>
                        <div>
                          <small>Phone</small>
                          <b>{draft.phone}</b>
                        </div>
                        <div>
                          <small>WhatsApp</small>
                          <b>{draft.same ? draft.phone : draft.wa}</b>
                        </div>
                        <div>
                          <small>Telegram</small>
                          <b>{draft.tg.trim() || "—"}</b>
                        </div>
                        <div>
                          <small>Profile</small>
                          <b>{draft.social}</b>
                        </div>

                        <div className="hd">
                          Section
                          <button type="button" onClick={() => handleGo("f2")}>
                            <CrIcon name="ed9" />
                            Edit
                          </button>
                        </div>
                        <div>
                          <small>Department</small>
                          <b>{currentDeptName}</b>
                        </div>
                        <div>
                          <small>Batch</small>
                          <b>{draft.batch}</b>
                        </div>
                        <div>
                          <small>Section</small>
                          <b>{draft.sec.toUpperCase()}</b>
                        </div>
                      </div>

                      <div className="cx-ro">
                        <button
                          type="button"
                          className="cx-go sec"
                          onClick={() => handleGo("f2")}
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          className="cx-go"
                          id="sub"
                          disabled={submitting}
                          onClick={handleSubmit}
                        >
                          <CrIcon name="sp9" />
                          {submitting ? "Submitting..." : "Submit"}
                        </button>
                      </div>
                    </>
                  )}

                  {view === "done" && (
                    <div className="cx-dn">
                      <div className="ck">
                        <CrIcon name="ck9" />
                      </div>
                      <h2>Application submitted</h2>
                      <p>
                        Thanks,{" "}
                        {(draft.name || diuUser?.displayName || "CR").split(
                          " "
                        )[0]}
                        . Your request is now in verification. We will confirm
                        with your department and email you at{" "}
                        {draft.email || diuUser?.email}.
                      </p>
                      <span className="rf">
                        Reference {refCode || "CR-PENDING"}
                      </span>
                      <button
                        type="button"
                        className="cx-go sec"
                        style={{ marginTop: "26px" }}
                        onClick={() => handleGo("intro")}
                      >
                        Back to start
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {notCrPopupOpen && (
        <div
          className="cx-pop-sc"
          role="dialog"
          aria-modal="true"
          aria-labelledby="not-cr-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNotCrPopupOpen(false);
          }}
        >
          <div className="cx-pop">
            <div className="icw">
              <CrIcon name="wn9" />
            </div>
            <h3 id="not-cr-title">Opps!! You are not a CR</h3>
            <p>
              This account is not verified as a Class Representative yet. Please
              verify your details to unlock CR features.
            </p>
            {notCrEmail && <span className="em">{notCrEmail}</span>}
            <div className="cx-ro">
              <button
                type="button"
                className="cx-go sec"
                onClick={() => setNotCrPopupOpen(false)}
              >
                Close
              </button>
              <button
                type="button"
                className="cx-go"
                onClick={() => {
                  setNotCrPopupOpen(false);
                  setView("f1");
                  setTimeout(() => {
                    document
                      .getElementById("cd")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 60);
                }}
              >
                Please verify
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className={`cx-ts${toastOn ? " on" : ""}`}
        id="ts"
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>

      <SiteFooter />
    </div>
  );
}
