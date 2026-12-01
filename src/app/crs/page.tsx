"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useDepartments,
  useActiveVersionId,
  useDirectory,
  fetchDbRest,
} from "@/lib/db";
import {
  Calendar,
  Clock,
  Megaphone,
  Users,
  AlertTriangle,
  Sparkles,
  Check,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Send,
  Building2,
  GraduationCap,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { ref, push, serverTimestamp, onValue, get } from "firebase/database";
import { SiGoogle } from "react-icons/si";
import {
  FaTelegramPlane,
  FaFacebookMessenger,
  FaDiscord,
  FaWhatsapp,
  FaGlobe,
} from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { SiteFooter } from "@/components/SiteFooter";
import { cn } from "@/lib/utils";

type Step = "intro" | "login" | "denied" | "personal" | "form" | "success";

function isDiuEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.)?diu\.edu\.bd$/.test(clean);
}

export default function CRSPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("intro");
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [existingRequest, setExistingRequest] = useState<any>(null);
  const [deniedEmail, setDeniedEmail] = useState("");

  // Form states
  const [personalName, setPersonalName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [personalPhone, setPersonalPhone] = useState("");
  const [personalWhatsapp, setPersonalWhatsapp] = useState("");
  const [facebookId, setFacebookId] = useState("");
  const [telegramNumber, setTelegramNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [batch, setBatch] = useState("");
  const [section, setSection] = useState("");

  useEffect(() => {
    let unsubscribeDb: (() => void) | undefined;
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (unsubscribeDb) {
        unsubscribeDb();
        unsubscribeDb = undefined;
      }
      setUser(currentUser);
      if (currentUser && isDiuEmail(currentUser.email)) {
        const requestsRef = ref(db, "crRequests");
        unsubscribeDb = onValue(
          requestsRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const data = snapshot.val();
              const reqs = Object.values(data) as any[];
              const myReq = reqs.find((r) => r.userEmail === currentUser.email);
              if (myReq) {
                setExistingRequest(myReq);
                if (myReq.status === "pending") {
                  setSection(myReq.section || "");
                  setBatch(myReq.batch || "");
                  setDepartment(myReq.department || "");
                  setStep((prev) => (prev === "intro" || prev === "login" ? "success" : prev));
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

  const handleRequestClick = () => {
    if (existingRequest?.status === "approved" && diuUser) {
      router.push("/profile");
    } else if (existingRequest?.status === "pending" && diuUser) {
      setStep("success");
    } else if (diuUser) {
      setStep("personal");
    } else {
      setStep("login");
    }
  };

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
        setStep("denied");
        toast.error("Access Denied: Only official DIU emails (@diu.edu.bd) are allowed.");
        return;
      }

      try {
        const banSnap = await get(ref(db, `banned_users/${res.user.uid}`));
        if (
          banSnap.exists() &&
          (banSnap.val()?.banned === true || banSnap.val()?.status === "banned")
        ) {
          await auth.signOut();
          sessionStorage.setItem("account_restricted", "true");
          window.dispatchEvent(
            new CustomEvent("diu:account-restricted", {
              detail: { email: res.user.email },
            })
          );
          return;
        }
      } catch {
        // Safe ignore if banned_users query fails
      }

      const snapshot = await get(ref(db, "crRequests"));
      if (snapshot.exists()) {
        const reqs = Object.values(snapshot.val()) as any[];
        const myReq = reqs.find((r) => r.userEmail === res.user.email);
        if (myReq) {
          setExistingRequest(myReq);
          if (myReq.status === "approved") {
            toast.success("Your CR access is already active!");
            return;
          } else if (myReq.status === "pending") {
            setSection(myReq.section || "");
            setBatch(myReq.batch || "");
            setDepartment(myReq.department || "");
            setStep("success");
            return;
          }
        }
      }

      setStep("personal");
    } catch (error) {
      console.error("Login failed:", error);
      toast.error(
        getFriendlyErrorMessage(
          error,
          "Sign-in was not completed. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!department || !batch || !section) return;
    if (!user || !isDiuEmail(user.email)) {
      const rejectedEmail = user?.email || "";
      await signOut(auth).catch(() => {});
      setUser(null);
      setExistingRequest(null);
      setDeniedEmail(rejectedEmail);
      setStep("denied");
      toast.error("Access Denied: Only official DIU emails (@diu.edu.bd) are allowed.");
      return;
    }

    try {
      setLoading(true);
      const requestsRef = ref(db, "crRequests");
      await push(requestsRef, {
        userId: user.uid,
        userName: personalName || user.displayName,
        userEmail: user.email,
        userPhoto: user.photoURL,
        studentId,
        personalPhone,
        personalWhatsapp,
        facebookId,
        telegramNumber,
        department,
        batch,
        section,
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setStep("success");
      toast.success("CR access request submitted!");
    } catch (error) {
      console.error("Failed to submit request:", error);
      toast.error(
        getFriendlyErrorMessage(
          error,
          "Failed to submit request. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const currentStageIndex =
    existingRequest?.status === "approved" && diuUser
      ? 3
      : step === "success" || (existingRequest?.status === "pending" && diuUser)
        ? 2
        : 1;

  const isApproved = existingRequest?.status === "approved" && Boolean(diuUser);

  const stepVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.25, ease: "easeOut" },
    },
    exit: {
      opacity: 0,
      y: -12,
      transition: { duration: 0.18, ease: "easeIn" },
    },
  };

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] text-[var(--fg)] flex flex-col">
      <main className="flex-1 w-full">
        <div className="w pt-5 sm:pt-8 pb-24 lg:pb-16">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 mb-6 sm:mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--fg)] transition-colors px-3 py-1.5 rounded-[10px] bg-[var(--card)] border border-[var(--border)] shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>

            <Link
              href="/cr-info"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--fg)] transition-colors px-3 py-1.5 rounded-[10px] bg-[var(--card)] border border-[var(--border)] shadow-xs"
            >
              <Users className="w-3.5 h-3.5" />
              <span>CR Directory</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Two-Column Responsive Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Left Column: CR Features & Value Prop */}
            <div className="lg:col-span-5 space-y-6">
              <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
                <div className="w-14 h-14 bg-[var(--card)] border border-[var(--border)] rounded-[14px] flex items-center justify-center mb-4 text-[var(--fg)] shadow-xs">
                  <Sparkles className="w-7 h-7" />
                </div>

                <div className="bg-[var(--card)] border border-[var(--border)] text-[var(--muted)] text-[11px] font-mono font-semibold px-3 py-1 rounded-[8px] uppercase tracking-wider mb-3 shadow-xs">
                  DIU Sync CR Features
                </div>

                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--fg)] mb-2.5 leading-[1.12]">
                  Get CR Access
                </h1>

                <p className="text-[var(--muted)] text-sm sm:text-[15px] max-w-md leading-relaxed">
                  Unlock powerful section management and announcement tools for
                  your batch.
                </p>
              </div>

              {/* Feature List */}
              <div className="space-y-3">
                <FeatureItem
                  icon={<Calendar className="w-5 h-5 text-blue-500" />}
                  iconBg="bg-blue-500/10 border-blue-500/20"
                  title="Manage Class Updates"
                  description="Cancel, reschedule, or add makeup classes instantly."
                />
                <FeatureItem
                  icon={<Clock className="w-5 h-5 text-purple-500" />}
                  iconBg="bg-purple-500/10 border-purple-500/20"
                  title="Add Exams & Deadlines"
                  description="Post upcoming lab evaluations, exams, and quiz dates."
                />
                <FeatureItem
                  icon={<Megaphone className="w-5 h-5 text-indigo-500" />}
                  iconBg="bg-indigo-500/10 border-indigo-500/20"
                  title="Send Announcements"
                  description="Broadcast important notices to your entire section."
                />
              </div>

              {/* 3-Step Horizontal Status Bar (Desktop visible here; also cleanly accessible above on mobile) */}
              <div className="bg-[var(--card)] rounded-[18px] p-4 flex items-center justify-between border border-[var(--border)] shadow-xs relative overflow-hidden">
                <StepBadge
                  num={1}
                  label="Submit"
                  active={currentStageIndex === 1}
                  completed={currentStageIndex > 1}
                />
                <ChevronRight className="w-4 h-4 text-[var(--muted)] opacity-60 shrink-0" />
                <StepBadge
                  num={2}
                  label="Verification"
                  active={currentStageIndex === 2}
                  completed={currentStageIndex > 2}
                />
                <ChevronRight className="w-4 h-4 text-[var(--muted)] opacity-60 shrink-0" />
                <StepBadge
                  num={3}
                  label="Activated"
                  active={currentStageIndex === 3}
                  completed={false}
                />
              </div>
            </div>

            {/* Right Column: Interactive Onboarding / Verification Card */}
            <div className="lg:col-span-7">
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-[22px] p-5 sm:p-8 shadow-sm relative overflow-hidden">
                {!authReady ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-3">
                    <div className="w-8 h-8 rounded-full border-2 border-[var(--border)] border-t-[var(--fg)] animate-spin" />
                    <p className="text-xs sm:text-sm text-[var(--muted)] font-medium">
                      Checking CR verification status...
                    </p>
                  </div>
                ) : isApproved ? (
                  <ApprovedView
                    request={existingRequest}
                    user={diuUser}
                  />
                ) : (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={step}
                      variants={stepVariants as any}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="w-full"
                    >
                      {step === "intro" && (
                        <IntroStep
                          user={diuUser}
                          onRequestClick={handleRequestClick}
                          onSwitchAccount={handleLogin}
                          loading={loading}
                        />
                      )}

                      {step === "login" && (
                        <LoginStep
                          onLogin={handleLogin}
                          onBack={() => setStep("intro")}
                          loading={loading}
                        />
                      )}

                      {step === "denied" && (
                        <DeniedStep
                          email={deniedEmail}
                          onRetry={handleLogin}
                          onBack={() => setStep("intro")}
                          loading={loading}
                        />
                      )}

                      {step === "personal" && (
                        <PersonalDetailsStep
                          user={diuUser}
                          name={personalName}
                          setName={setPersonalName}
                          studentId={studentId}
                          setStudentId={setStudentId}
                          phone={personalPhone}
                          setPhone={setPersonalPhone}
                          whatsapp={personalWhatsapp}
                          setWhatsapp={setPersonalWhatsapp}
                          facebookId={facebookId}
                          setFacebookId={setFacebookId}
                          telegramNumber={telegramNumber}
                          setTelegramNumber={setTelegramNumber}
                          onBack={() => setStep("intro")}
                          onSwitchAccount={handleLogin}
                          onNext={() => setStep("form")}
                        />
                      )}

                      {step === "form" && (
                        <FormStep
                          department={department}
                          setDepartment={setDepartment}
                          batch={batch}
                          setBatch={setBatch}
                          section={section}
                          setSection={setSection}
                          onBack={() => setStep("personal")}
                          onSubmit={handleSubmitRequest}
                          loading={loading}
                        />
                      )}

                      {step === "success" && (
                        <SuccessStep
                          section={section}
                          department={department}
                          batch={batch}
                          onDone={() => router.push("/")}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

function StepBadge({
  num,
  label,
  active,
  completed,
}: {
  num: number;
  label: string;
  active: boolean;
  completed: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 transition-opacity",
        active || completed ? "opacity-100" : "opacity-55"
      )}
    >
      <div
        className={cn(
          "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors",
          active
            ? "bg-[var(--primary)] text-[var(--on-primary)] shadow-sm"
            : completed
              ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
              : "bg-[var(--sub)] text-[var(--muted)] border border-[var(--border)]"
        )}
      >
        {completed ? <Check className="w-3.5 h-3.5" /> : num}
      </div>
      <span
        className={cn(
          "text-xs",
          active
            ? "font-bold text-[var(--fg)]"
            : "font-medium text-[var(--muted)]"
        )}
      >
        {label}
      </span>
    </div>
  );
}

function ApprovedView({ request, user }: { request: any; user: User | null }) {
  return (
    <div className="flex flex-col items-center text-center py-6 sm:py-8">
      <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/25 rounded-[16px] flex items-center justify-center mb-5 text-emerald-500">
        <CheckCircle2 className="w-8 h-8" />
      </div>

      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-[8px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mb-3">
        Verified Class Representative
      </span>

      <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)] mb-2">
        CR Access Active
      </h2>
      <p className="text-sm text-[var(--muted)] max-w-md mb-6 leading-relaxed">
        Your account ({request?.userEmail || user?.email}) is verified as an
        official CR. You have full access to manage section notices and class
        updates.
      </p>

      {(request?.department || request?.batch || request?.section) && (
        <div className="w-full max-w-md bg-[var(--sub)] border border-[var(--border)] rounded-[14px] p-4 mb-7 grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-0.5">
              Department
            </p>
            <p className="text-sm font-bold text-[var(--fg)] uppercase">
              {request.department || "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-0.5">
              Batch
            </p>
            <p className="text-sm font-bold text-[var(--fg)]">
              {request.batch || "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-0.5">
              Section
            </p>
            <p className="text-sm font-bold text-[var(--fg)]">
              {request.section || "—"}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
        <Link
          href="/profile"
          className="btn p flex-1 h-12 rounded-[12px] text-sm font-semibold flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Open CR Profile</span>
        </Link>
        <Link
          href="/academic"
          className="btn flex-1 h-12 rounded-[12px] text-sm font-semibold flex items-center justify-center gap-2"
        >
          <Megaphone className="w-4 h-4" />
          <span>Notice Board</span>
        </Link>
      </div>
    </div>
  );
}

function IntroStep({
  user,
  onRequestClick,
  onSwitchAccount,
  loading,
}: {
  user: User | null;
  onRequestClick: () => void;
  onSwitchAccount: () => void;
  loading: boolean;
}) {
  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <span className="inline-block text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--muted)] mb-1.5">
            CR Verification Portal
          </span>
          <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--fg)]">
            Request CR Access
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1 leading-relaxed">
            Submit your university identity and section details to get verified
            as an official Class Representative.
          </p>
        </div>
        <div className="w-11 h-11 rounded-[12px] bg-[var(--sub)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[var(--fg)]">
          <ShieldCheck className="w-5 h-5" />
        </div>
      </div>

      {/* Signed-in account preview if user already authenticated */}
      {user && (
        <div className="bg-[var(--sub)] border border-[var(--border)] rounded-[14px] p-3.5 mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || "User"}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-[var(--border)] shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-xs font-bold shrink-0">
                {(user.displayName || user.email || "U")[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--fg)] truncate">
                {user.displayName || "Signed in"}
              </p>
              <p className="text-[11px] text-[var(--muted)] truncate">
                {user.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchAccount}
            disabled={loading}
            className="text-[11px] font-semibold px-2.5 py-1.5 rounded-[8px] bg-[var(--card)] border border-[var(--border)] hover:border-[var(--muted)] text-[var(--fg)] transition-colors shrink-0 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={cn("w-3 h-3", loading && "animate-spin")} />
            Switch
          </button>
        </div>
      )}

      {/* Checklist of requirements */}
      <div className="bg-[var(--sub)]/70 border border-[var(--border)] rounded-[14px] p-4 mb-5 space-y-2.5">
        <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--muted)]">
          Before you continue
        </p>
        <div className="space-y-2 text-xs text-[var(--fg)]">
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-[10px] font-bold shrink-0">
              1
            </span>
            <span>
              Official DIU email address (e.g.{" "}
              <span className="font-mono text-[var(--muted)]">
                232-35-001@diu.edu.bd
              </span>
              )
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-[10px] font-bold shrink-0">
              2
            </span>
            <span>Verifiable Student ID, Phone, WhatsApp & social links</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-[10px] font-bold shrink-0">
              3
            </span>
            <span>Your assigned Department, Batch & Section</span>
          </div>
        </div>
      </div>

      {/* Warning Notice */}
      <div className="bg-destructive/10 border border-destructive/20 rounded-[14px] p-4 flex items-start gap-3 mb-6">
        <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
        <p className="text-xs font-medium text-destructive/90 leading-relaxed">
          CR Access is strictly for officially elected CRs. Misuse may result in
          an account ban.
        </p>
      </div>

      {/* Primary CTA */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={onRequestClick}
        className="w-full bg-[var(--primary)] hover:opacity-90 text-[var(--on-primary)] font-bold py-4 rounded-[14px] flex items-center justify-center gap-2.5 transition-all shadow-sm relative overflow-hidden cursor-pointer"
      >
        <Sparkles className="w-5 h-5" />
        <span className="text-base">
          {user ? "Continue CR Application" : "Request CR Access"}
        </span>
      </motion.button>
    </div>
  );
}

function LoginStep({
  onLogin,
  onBack,
  loading,
}: {
  onLogin: () => void;
  onBack: () => void;
  loading: boolean;
}) {
  return (
    <div className="flex flex-col">
      <div className="mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
      </div>

      <div className="flex flex-col items-center justify-center text-center py-4 sm:py-6">
        <div className="w-16 h-16 bg-[var(--sub)] border border-[var(--border)] rounded-[14px] flex items-center justify-center text-[var(--fg)] mb-5">
          <ShieldCheck className="w-8 h-8" />
        </div>

        <h3 className="text-2xl font-display font-bold mb-2.5 tracking-tight text-[var(--fg)]">
          Authentication Required
        </h3>
        <p className="text-[var(--muted)] text-sm max-w-sm mb-6 leading-relaxed">
          Please sign in with your official university email to continue.
        </p>

        <div className="w-full bg-[var(--sub)] border border-[var(--border)] rounded-[14px] p-4 mb-7 flex items-start gap-3 text-left">
          <AlertTriangle className="w-5 h-5 text-[var(--muted)] shrink-0 mt-0.5" />
          <p className="text-xs font-medium text-[var(--muted)] leading-relaxed">
            You must log in using your university-provided email address (e.g.
            232-35-001@diu.edu.bd). Personal emails will be rejected.
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={onLogin}
          disabled={loading}
          className="w-full px-6 bg-[var(--fg)] hover:opacity-90 text-[var(--bg)] font-semibold py-3.5 rounded-[12px] flex items-center justify-center gap-2.5 transition-all shadow-xs disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
        >
          <SiGoogle className="w-4 h-4" />
          {loading ? "Signing in..." : "Continue with Google"}
        </motion.button>
      </div>
    </div>
  );
}

function DeniedStep({
  email,
  onRetry,
  onBack,
  loading,
}: {
  email: string;
  onRetry: () => void;
  onBack: () => void;
  loading: boolean;
}) {
  return (
    <div className="flex flex-col">
      <div className="mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
      </div>

      <div className="flex flex-col items-center justify-center text-center py-4 sm:py-6">
        <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/20 rounded-full flex items-center justify-center text-rose-500 mb-5">
          <XCircle className="w-8 h-8" />
        </div>

        <h3 className="text-2xl font-display font-bold mb-2 tracking-tight text-[var(--fg)]">
          Access Denied
        </h3>

        {email && (
          <div className="bg-[var(--sub)] border border-[var(--border)] rounded-[8px] px-3 py-1 text-xs font-mono text-[var(--muted)] mb-3 max-w-full truncate">
            {email}
          </div>
        )}

        <p className="text-[var(--muted)] text-sm max-w-sm mb-6 leading-relaxed">
          Only official DIU university email addresses (e.g.{" "}
          <span className="font-mono text-[var(--fg)]">
            232-35-001@diu.edu.bd
          </span>
          ) are permitted to sign in for CR Access. Personal emails are
          blocked.
        </p>

        <div className="w-full bg-rose-500/10 border border-rose-500/20 rounded-[14px] p-4 mb-7 flex items-start gap-3 text-left">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <p className="text-xs font-medium text-rose-500/95 leading-relaxed">
            Please switch to your official{" "}
            <span className="font-mono font-semibold">@diu.edu.bd</span> Google
            account to continue.
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={onRetry}
          disabled={loading}
          className="w-full px-6 bg-[var(--fg)] hover:opacity-90 text-[var(--bg)] font-semibold py-3.5 rounded-[12px] flex items-center justify-center gap-2.5 transition-all shadow-xs disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
        >
          <SiGoogle className="w-4 h-4" />
          {loading ? "Signing in..." : "Try Again with DIU Email"}
        </motion.button>
      </div>
    </div>
  );
}

function PersonalDetailsStep({
  user,
  name,
  setName,
  studentId,
  setStudentId,
  phone,
  setPhone,
  whatsapp,
  setWhatsapp,
  facebookId,
  setFacebookId,
  telegramNumber,
  setTelegramNumber,
  onBack,
  onSwitchAccount,
  onNext,
}: {
  user: User | null;
  name: string;
  setName: (v: string) => void;
  studentId: string;
  setStudentId: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  whatsapp: string;
  setWhatsapp: (v: string) => void;
  facebookId: string;
  setFacebookId: (v: string) => void;
  telegramNumber: string;
  setTelegramNumber: (v: string) => void;
  onBack: () => void;
  onSwitchAccount: () => void;
  onNext: () => void;
}) {
  const isFormValid =
    name.trim() && studentId.trim() && phone.trim() && whatsapp.trim();

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        <span className="text-[11px] font-mono font-semibold text-[var(--muted)] uppercase tracking-wider">
          Step 1 of 2 • Personal Info
        </span>
      </div>

      <div className="mb-5">
        <h2 className="text-2xl font-display font-bold mb-1 text-[var(--fg)]">
          Personal Details
        </h2>
        <p className="text-[var(--muted)] text-sm">
          Enter your verifiable information
        </p>
      </div>

      {user?.email && (
        <div className="bg-[var(--sub)] border border-[var(--border)] rounded-[12px] px-3.5 py-2.5 mb-5 flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--muted)] truncate">
            Signed in as{" "}
            <strong className="text-[var(--fg)] font-semibold">
              {user.email}
            </strong>
          </span>
          <button
            type="button"
            onClick={onSwitchAccount}
            className="text-[11px] font-semibold text-[var(--fg)] underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Switch
          </button>
        </div>
      )}

      <div className="w-full space-y-4 mb-7">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="Full Name *"
            value={name}
            onChange={setName}
            placeholder="John Doe"
          />
          <InputField
            label="Student ID *"
            value={studentId}
            onChange={setStudentId}
            placeholder="232-35-XXX"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="Phone Number *"
            value={phone}
            onChange={setPhone}
            type="tel"
            placeholder="01XXXXXXXXX"
          />
          <InputField
            label="WhatsApp *"
            value={whatsapp}
            onChange={setWhatsapp}
            type="tel"
            placeholder="01XXXXXXXXX"
            highlightColor="emerald"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="Telegram"
            value={telegramNumber}
            onChange={setTelegramNumber}
            type="tel"
            placeholder="01XXXXXXXXX"
            highlightColor="blue"
          />
          <InputField
            label="Facebook Profile"
            value={facebookId}
            onChange={setFacebookId}
            type="url"
            placeholder="https://facebook.com/user"
            highlightColor="indigo"
          />
        </div>
      </div>

      <motion.button
        type="button"
        whileHover={isFormValid ? { scale: 1.01 } : {}}
        whileTap={isFormValid ? { scale: 0.99 } : {}}
        onClick={onNext}
        disabled={!isFormValid}
        className="w-full bg-[var(--fg)] disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-90 text-[var(--bg)] font-semibold py-3.5 rounded-[12px] flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
      >
        Continue
        <ChevronRight className="w-4 h-4" />
      </motion.button>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  highlightColor = "primary",
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: string;
  highlightColor?: "primary" | "emerald" | "blue" | "indigo";
}) {
  const getGlowClasses = () => {
    switch (highlightColor) {
      case "emerald":
        return "focus:border-emerald-500/60 focus:ring-emerald-500/15";
      case "blue":
        return "focus:border-blue-500/60 focus:ring-blue-500/15";
      case "indigo":
        return "focus:border-indigo-500/60 focus:ring-indigo-500/15";
      default:
        return "focus:border-[var(--fg)]/40 focus:ring-[var(--fg)]/10";
    }
  };

  const getLabelColor = () => {
    switch (highlightColor) {
      case "emerald":
        return "text-emerald-500";
      case "blue":
        return "text-blue-500";
      case "indigo":
        return "text-indigo-500";
      default:
        return "text-[var(--fg)]";
    }
  };

  return (
    <div className="space-y-1.5">
      <label
        className={`block text-[11px] font-bold uppercase tracking-wider ml-0.5 transition-colors ${getLabelColor()}`}
      >
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-[var(--sub)] border border-[var(--border)] rounded-[12px] py-3 px-4 text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/60 focus:outline-none focus:ring-4 focus:bg-[var(--card)] transition-all shadow-xs ${getGlowClasses()}`}
      />
    </div>
  );
}

function FormStep({
  department,
  setDepartment,
  batch,
  setBatch,
  section,
  setSection,
  onBack,
  onSubmit,
  loading,
}: {
  department: string;
  setDepartment: (v: string) => void;
  batch: string;
  setBatch: (v: string) => void;
  section: string;
  setSection: (v: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  loading: boolean;
}) {
  const isFormValid = department.trim() && batch.trim() && section.trim();

  const { departments, loading: deptLoading } = useDepartments();
  const { versionId } = useActiveVersionId(department);
  const { directory, loading: dirLoading } = useDirectory(versionId);

  const batches = Object.keys(directory || {});
  const sections = directory?.[batch] || [];

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        <span className="text-[11px] font-mono font-semibold text-[var(--muted)] uppercase tracking-wider">
          Step 2 of 2 • Class Info
        </span>
      </div>

      <div className="mb-6">
        <h2 className="text-2xl font-display font-bold mb-1 text-[var(--fg)]">
          Class Details
        </h2>
        <p className="text-[var(--muted)] text-sm">
          Select the batch and section you represent
        </p>
      </div>

      <div className="space-y-4 mb-8">
        <SelectField
          label="Department"
          icon={<Building2 className="w-4 h-4 text-[var(--fg)]" />}
          value={department}
          onChange={(val: string) => {
            setDepartment(val);
            setBatch("");
            setSection("");
          }}
          options={departments.map((d) => ({ value: d.id, label: d.name }))}
          placeholder={deptLoading ? "Loading departments..." : "Select Department"}
          disabled={deptLoading}
        />

        <SelectField
          label="Batch"
          icon={<GraduationCap className="w-4 h-4 text-[var(--fg)]" />}
          value={batch}
          onChange={(val: string) => {
            setBatch(val);
            setSection("");
          }}
          options={batches.map((b) => ({ value: b, label: `Batch ${b}` }))}
          placeholder={dirLoading ? "Loading..." : "Select Batch"}
          disabled={!department || batches.length === 0}
        />

        <SelectField
          label="Section"
          icon={<Users className="w-4 h-4 text-[var(--fg)]" />}
          value={section}
          onChange={setSection}
          options={sections.map((s) => ({ value: s, label: `Section ${s}` }))}
          placeholder="Select Section"
          disabled={!batch || sections.length === 0}
        />
      </div>

      <motion.button
        type="button"
        whileHover={isFormValid && !loading ? { scale: 1.01 } : {}}
        whileTap={isFormValid && !loading ? { scale: 0.99 } : {}}
        onClick={onSubmit}
        disabled={!isFormValid || loading}
        className="w-full bg-[var(--primary)] disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-90 text-[var(--on-primary)] font-bold py-4 rounded-[14px] flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
      >
        <Send className="w-4 h-4" />
        {loading ? "Submitting..." : "Submit Request"}
      </motion.button>
    </div>
  );
}

function SelectField({
  label,
  icon,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg)] ml-0.5">
        {label}
      </label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger className="w-full bg-[var(--sub)] border border-[var(--border)] py-5 text-sm text-[var(--fg)] rounded-[12px] pl-4 pr-4 hover:border-[var(--muted)] focus:ring-4 focus:ring-[var(--fg)]/10 transition-all disabled:opacity-50 shadow-xs h-[52px]">
          <div className="flex items-center gap-3">
            {icon}
            <SelectValue placeholder={placeholder} />
          </div>
        </SelectTrigger>
        <SelectContent className="max-h-[300px] bg-[var(--card)] border-[var(--border)] shadow-xl rounded-[12px]">
          {options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              className="cursor-pointer focus:bg-[var(--sub)] rounded-[8px] my-0.5"
            >
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function SuccessStep({
  section,
  department,
  batch,
  onDone,
}: {
  section: string;
  department?: string;
  batch?: string;
  onDone: () => void;
}) {
  const [fastTrackLinks, setFastTrackLinks] = useState<any[]>([]);
  const [communityLinks, setCommunityLinks] = useState<any[]>([]);

  useEffect(() => {
    let isActive = true;
    let settled = false;
    const timer = setTimeout(async () => {
      if (settled) return;
      try {
        const restVal = await fetchDbRest<{
          fastTrackLinks?: any[];
          communityLinks?: any[];
        }>("crSettings", 5000);
        if (!isActive || settled || !restVal) return;
        setFastTrackLinks(restVal.fastTrackLinks || []);
        setCommunityLinks(restVal.communityLinks || []);
      } catch (err) {
        console.warn("CR settings REST fallback failed:", err);
      }
    }, 2800);

    const settingsRef = ref(db, "crSettings");
    const unsubscribe = onValue(
      settingsRef,
      (snapshot) => {
        if (!isActive) return;
        settled = true;
        clearTimeout(timer);
        if (snapshot.exists()) {
          setFastTrackLinks(snapshot.val().fastTrackLinks || []);
          setCommunityLinks(snapshot.val().communityLinks || []);
        }
      },
      (err) => {
        console.warn("CR settings listener error:", err);
      }
    );
    return () => {
      isActive = false;
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const getPlatformIcon = (platform: string, className: string = "w-4 h-4") => {
    switch (platform) {
      case "facebook":
        return <FaFacebookMessenger className={className} />;
      case "telegram":
        return <FaTelegramPlane className={className} />;
      case "discord":
        return <FaDiscord className={className} />;
      case "whatsapp":
        return <FaWhatsapp className={className} />;
      default:
        return <FaGlobe className={className} />;
    }
  };

  return (
    <div className="flex flex-col items-center py-2">
      <div className="w-16 h-16 bg-[var(--sub)] border border-[var(--border)] rounded-[14px] flex items-center justify-center text-[var(--fg)] mb-5">
        <Check className="w-8 h-8 text-[var(--fg)]" strokeWidth={2.5} />
      </div>

      <h3 className="text-2xl sm:text-3xl font-display font-bold mb-1.5 tracking-tight text-[var(--fg)]">
        Submitted!
      </h3>
      <p className="text-[var(--muted)] text-sm text-center max-w-sm mb-4">
        Your CR request is under review.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
        {department && (
          <span className="bg-[var(--sub)] text-[var(--muted)] text-xs font-mono font-semibold px-3 py-1 rounded-[8px] border border-[var(--border)] uppercase tracking-wider">
            {department}
          </span>
        )}
        {batch && (
          <span className="bg-[var(--sub)] text-[var(--muted)] text-xs font-mono font-semibold px-3 py-1 rounded-[8px] border border-[var(--border)] uppercase tracking-wider">
            Batch {batch}
          </span>
        )}
        <span className="bg-[var(--sub)] text-[var(--fg)] text-xs font-mono font-semibold px-3 py-1 rounded-[8px] border border-[var(--border)] uppercase tracking-widest">
          Section {section}
        </span>
      </div>

      <div className="w-full bg-[var(--sub)]/60 rounded-[16px] p-5 mb-4 border border-[var(--border)]">
        <h4 className="text-[11px] font-mono font-bold text-[var(--muted)] uppercase tracking-wider mb-5 text-center">
          Verification Timeline
        </h4>

        <div className="relative space-y-6">
          <div className="absolute left-[13px] top-3 bottom-4 w-[2px] bg-[var(--border)]" />

          <div className="relative pl-11">
            <div className="absolute left-0 top-0.5 w-7 h-7 bg-[var(--card)] border border-[var(--border)] rounded-full flex items-center justify-center">
              <Check className="w-4 h-4 text-[var(--fg)]" />
            </div>
            <h5 className="text-sm font-semibold text-[var(--fg)]">
              Request Received
            </h5>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Sent to the admin team.
            </p>
          </div>

          <div className="relative pl-11">
            <div className="absolute left-0 top-0.5 w-7 h-7 bg-[var(--card)] border border-[var(--border)] rounded-full flex items-center justify-center">
              <Clock className="w-3.5 h-3.5 text-[var(--muted)]" />
            </div>
            <h5 className="text-sm font-semibold text-[var(--fg)]">
              In Review
            </h5>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Verifying details with the database.
            </p>
          </div>
        </div>
      </div>

      {(fastTrackLinks.length > 0 || communityLinks.length === 0) && (
        <div className="w-full bg-[var(--sub)]/60 rounded-[16px] p-5 mb-6 border border-[var(--border)]">
          <div className="flex justify-center items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-[var(--fg)]" />
            <h4 className="text-sm font-display font-bold text-[var(--fg)]">
              Fast-Track Approval
            </h4>
          </div>
          <p className="text-xs text-[var(--muted)] text-center mb-4 leading-relaxed">
            Share your details in our community group to get verified instantly:
          </p>

          <div className="flex flex-wrap justify-center gap-2.5">
            {fastTrackLinks.length > 0 ? (
              fastTrackLinks.map((link) => (
                <motion.a
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[140px] bg-[var(--card)] hover:bg-[var(--card-hover)] border border-[var(--border)] text-[var(--fg)] py-2.5 px-3 rounded-[10px] flex items-center justify-center gap-2 text-xs font-semibold transition-colors"
                >
                  {getPlatformIcon(link.platform)}
                  {link.label}
                </motion.a>
              ))
            ) : (
              <p className="text-xs text-[var(--muted)] py-1 italic">
                No fast-track channels configured.
              </p>
            )}
          </div>
        </div>
      )}

      <motion.button
        type="button"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={onDone}
        className="w-full bg-[var(--fg)] text-[var(--bg)] font-semibold py-3.5 rounded-[12px] transition-all shadow-xs cursor-pointer"
      >
        Done
      </motion.button>
    </div>
  );
}

function FeatureItem({
  icon,
  iconBg,
  title,
  description,
}: {
  icon: React.ReactNode;
  iconBg?: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-[var(--card)] rounded-[14px] p-4 flex gap-3.5 border border-[var(--border)] shadow-xs items-center hover:bg-[var(--sub)]/70 transition-colors">
      <div
        className={cn(
          "w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 border",
          iconBg || "border-[var(--border)] bg-[var(--sub)] text-[var(--fg)]"
        )}
      >
        {icon}
      </div>
      <div>
        <h3 className="font-semibold text-[var(--fg)] mb-0.5 text-sm">
          {title}
        </h3>
        <p className="text-xs text-[var(--muted)] leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}
