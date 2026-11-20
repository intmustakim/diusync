"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { auth, db } from "@/lib/firebase";
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { ref, get } from "firebase/database";
import { Teacher } from "@/lib/types";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { LogIn, ArrowRight, XCircle, CheckCircle2, User, Clock, Phone, CalendarCheck } from "lucide-react";

type AuthState = "idle" | "loading" | "verifying" | "confirm_initial" | "denied";

export default function FacultyLoginPage() {
  const router = useRouter();
  const [authState, setAuthState] = useState<AuthState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [matchedTeacher, setMatchedTeacher] = useState<Teacher | null>(null);

  // Check if already logged in and verified
  useEffect(() => {
    const checkUser = async () => {
      const user = auth.currentUser;
      if (user && user.email) {
        verifyFacultyEmail(user.email);
      }
    };
    // Let Firebase auth state initialize first
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user && user.email) {
        verifyFacultyEmail(user.email);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      setAuthState("loading");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);
      
      if (result.user.email) {
        await verifyFacultyEmail(result.user.email);
      } else {
        setAuthState("denied");
        setErrorMsg("Failed to retrieve a verified email address from Google.");
      }
    } catch (error: any) {
      console.error("Login failed:", error);
      setAuthState("idle");
      setErrorMsg(getFriendlyErrorMessage(error, "Sign-in was not completed. Please try again."));
    }
  };

  const verifyFacultyEmail = async (email: string) => {
    setAuthState("verifying");
    try {
      const user = auth.currentUser;
      if (user) {
        try {
          const banSnap = await get(ref(db, `banned_users/${user.uid}`));
          if (banSnap.exists() && (banSnap.val()?.banned === true || banSnap.val()?.status === "banned")) {
            await signOut(auth).catch(() => {});
            localStorage.removeItem("faculty_teacher_id");
            sessionStorage.setItem("account_restricted", "true");
            window.dispatchEvent(new CustomEvent("diu:account-restricted", { detail: { email } }));
            setAuthState("denied");
            setErrorMsg("We notice a abnormal activities on your account so that your account got restricted . Please contact admin to unrestrict it again .");
            return;
          }
        } catch {
          // Safe ignore if banned_users query fails
        }
      }

      // Fetch all teachers to find by email
      const teachersRef = ref(db, "teachers");
      const snapshot = await get(teachersRef);
      
      if (snapshot.exists()) {
        const teachersData = snapshot.val();
        const teacher = Object.values(teachersData).find(
          (t: any) => t.email && t.email.toLowerCase() === email.toLowerCase()
        ) as Teacher | undefined;

        if (teacher) {
          setMatchedTeacher(teacher);
          setAuthState("confirm_initial");
        } else {
          // Just show denied state, do not automatically sign out 
          // to prevent logging out admin sessions in other tabs.
          setAuthState("denied");
        }
      } else {
        setAuthState("denied");
      }
    } catch (error) {
      console.error("Verification failed:", error);
      setAuthState("denied");
      setErrorMsg(getFriendlyErrorMessage(error, "Unable to verify faculty profile. Please try again."));
    }
  };

  const confirmAndProceed = () => {
    if (matchedTeacher) {
      // We can store the matched teacher ID in localStorage for easy access in dashboard
      localStorage.setItem("faculty_teacher_id", matchedTeacher.id);
      router.push("/faculty/dashboard");
    }
  };

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] flex flex-col items-center pt-0">
      <main className="flex-1 w-full flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-center">
          
          {/* Instructions Column */}
          <div className="space-y-6 hidden md:block">
            <div>
              <span className="inline-block text-[11px] font-bold tracking-[0.14em] uppercase text-[var(--muted)] mb-2">
                Faculty Portal
              </span>
              <h1 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--fg)] mb-3">
                Faculty Zone
              </h1>
              <p className="text-[var(--muted)] text-sm sm:text-base leading-relaxed">
                Manage your academic routine, update your faculty contact details, and set your student counseling hours.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5 p-3.5 rounded-[12px] border border-[var(--border)] bg-[var(--card)]">
                <div className="w-10 h-10 rounded-[8px] bg-[var(--card-hover)] flex items-center justify-center shrink-0 border border-[var(--border)]">
                  <CalendarCheck className="w-5 h-5 text-[var(--fg)]" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[var(--fg)]">Your Routine</h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">View your personalized class schedule based on the live routine.</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5 p-3.5 rounded-[12px] border border-[var(--border)] bg-[var(--card)]">
                <div className="w-10 h-10 rounded-[8px] bg-[var(--card-hover)] flex items-center justify-center shrink-0 border border-[var(--border)]">
                  <Clock className="w-5 h-5 text-[var(--fg)]" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[var(--fg)]">Counseling Hours</h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">Set and publish open counseling slots directly for students.</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5 p-3.5 rounded-[12px] border border-[var(--border)] bg-[var(--card)]">
                <div className="w-10 h-10 rounded-[8px] bg-[var(--card-hover)] flex items-center justify-center shrink-0 border border-[var(--border)]">
                  <User className="w-5 h-5 text-[var(--fg)]" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[var(--fg)]">Profile Management</h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">Update your contact numbers and profile photo.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Login Card */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-6 sm:p-8 shadow-xs relative">
            <AnimatePresence mode="wait">
              
              {/* IDLE STATE */}
              {authState === "idle" && (
                <div key="idle" className="space-y-6">
                  <div className="text-center">
                    <div className="w-12 h-12 bg-[var(--card-hover)] rounded-full flex items-center justify-center mx-auto mb-3 border border-[var(--border)]">
                      <LogIn className="w-5 h-5 text-[var(--fg)]" />
                    </div>
                    <h2 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-[var(--fg)]">Faculty Sign In</h2>
                    <p className="text-[var(--muted)] mt-1.5 text-xs sm:text-sm">
                      Please sign in with your official university email address to access the Faculty Zone.
                    </p>
                  </div>

                  <button
                    onClick={handleGoogleLogin}
                    className="w-full flex items-center justify-center gap-3 bg-primary text-primary-foreground h-11 rounded-[8px] text-sm font-semibold hover:opacity-90 transition-opacity"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    Continue with Google
                  </button>
                  {errorMsg && (
                    <p className="text-xs text-rose-500 text-center font-medium">{errorMsg}</p>
                  )}
                </div>
              )}

              {/* LOADING & VERIFYING STATE */}
              {(authState === "loading" || authState === "verifying") && (
                <div
                  key="loading"
                  className="flex flex-col items-center justify-center py-10 space-y-4"
                >
                  <div className="w-10 h-10 border-2 border-[var(--border)] border-t-[var(--fg)] rounded-full animate-spin" />
                  <div className="text-center">
                    <h3 className="text-sm font-bold text-[var(--fg)]">
                      {authState === "loading" ? "Authenticating..." : "Verifying Faculty Profile..."}
                    </h3>
                    <p className="text-[var(--muted)] text-xs mt-1">
                      Please wait a moment.
                    </p>
                  </div>
                </div>
              )}

              {/* CONFIRM INITIAL STATE */}
              {authState === "confirm_initial" && matchedTeacher && (
                <div key="confirm" className="space-y-5 text-center">
                  <div className="w-14 h-14 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                    <CheckCircle2 className="w-7 h-7 text-emerald-500" />
                  </div>
                  
                  <div>
                    <h2 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-[var(--fg)]">Welcome, {matchedTeacher.name}!</h2>
                    <p className="text-[var(--muted)] mt-1 text-xs">
                      We found your profile in the directory. Please confirm your initial to proceed.
                    </p>
                  </div>

                  <div className="bg-[var(--card-hover)] border border-[var(--border)] rounded-[12px] p-5 my-4">
                    <p className="text-[11px] text-[var(--muted)] uppercase tracking-widest font-bold mb-1">Your Initial</p>
                    <p className="text-4xl font-black text-[var(--fg)]">{matchedTeacher.initial}</p>
                  </div>

                  <button
                    onClick={confirmAndProceed}
                    className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground h-11 rounded-[8px] text-sm font-semibold hover:opacity-90 transition-opacity group"
                  >
                    <span>Proceed to Dashboard</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                  
                  <button
                    onClick={() => {
                      signOut(auth);
                      setAuthState("idle");
                    }}
                    className="text-[var(--muted)] text-xs hover:text-[var(--fg)] underline block w-full"
                  >
                    Not you? Sign out
                  </button>
                </div>
              )}

              {/* DENIED STATE */}
              {authState === "denied" && (
                <div key="denied" className="space-y-5 text-center">
                  <div className="w-14 h-14 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto border border-rose-500/20">
                    <XCircle className="w-7 h-7 text-rose-500" />
                  </div>
                  
                  <div>
                    <h2 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-[var(--fg)]">Access Denied</h2>
                    <p className="text-[var(--muted)] mt-2 text-xs leading-relaxed">
                      Your email address was not found in our faculty database. <br />
                      If you are a faculty member, kindly contact the administrator to have your profile added.
                    </p>
                  </div>

                  <a
                    href="https://wa.me/mustakim.error"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 bg-[#25D366] text-white h-11 rounded-[8px] text-sm font-semibold hover:opacity-90 transition-opacity"
                  >
                    <Phone className="w-4 h-4" />
                    Contact Admin on WhatsApp
                  </a>

                  <button
                    onClick={() => {
                      signOut(auth);
                      setAuthState("idle");
                      setErrorMsg("");
                    }}
                    className="text-[var(--muted)] text-xs hover:text-[var(--fg)] underline block w-full"
                  >
                    Try another account
                  </button>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
