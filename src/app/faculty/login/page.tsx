"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { auth, db } from "@/lib/firebase";
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from "firebase/auth";
import { ref, get } from "firebase/database";
import { Teacher } from "@/lib/types";
import { LogIn, ArrowRight, XCircle, CheckCircle2, User, Clock, Phone, CalendarCheck } from "lucide-react";

type AuthState = "idle" | "loading" | "verifying" | "confirm_initial" | "denied";

export default function FacultyLoginPage() {
  const router = useRouter();
  const [authState, setAuthState] = useState<AuthState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [matchedTeacher, setMatchedTeacher] = useState<Teacher | null>(null);

  // Check if already logged in and verified
  useEffect(() => {
    const checkRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result?.user?.email) {
          // Verification will happen in onAuthStateChanged
          console.log("Redirect login successful");
        }
      } catch (error) {
        console.error("Redirect login failed:", error);
        setAuthState("idle");
      }
    };
    checkRedirect();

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
      
      // Check if we are in a PWA or mobile environment
      const isPWA = window.matchMedia('(display-mode: standalone)').matches || 
                    (window.navigator as any).standalone || 
                    document.referrer.includes('android-app://');
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

      if (isPWA || isMobile) {
        // Use redirect for PWAs and Mobile as popups are often blocked or problematic
        await signInWithRedirect(auth, provider);
      } else {
        // Desktop can use popup
        const result = await signInWithPopup(auth, provider);
        if (result.user.email) {
          await verifyFacultyEmail(result.user.email);
        } else {
          setAuthState("denied");
          setErrorMsg("Failed to retrieve email from Google.");
        }
      }
    } catch (error: any) {
      console.error("Login failed:", error);
      setAuthState("idle");
    }
  };

  const verifyFacultyEmail = async (email: string) => {
    setAuthState("verifying");
    try {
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
      setErrorMsg("Error verifying faculty status.");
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
    <div className="min-h-screen bg-background flex flex-col pt-0">
      <main className="flex-1 flex items-center justify-center p-6 relative overflow-hidden">
        {/* Background elements */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[100px] -z-10 pointer-events-none" />
        
        <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-center z-10">
          
          {/* Instructions Column */}
          <div className="space-y-8 hidden md:block">
            <div>
              <h1 className="text-4xl font-black text-foreground mb-4">
                Faculty <span className="text-primary">Zone</span>
              </h1>
              <p className="text-muted-foreground text-lg">
                Manage your academic schedule, update your profile, and set your counseling hours efficiently.
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Your Routine</h3>
                  <p className="text-sm text-muted-foreground mt-1">View your personalized class schedule based on the master routine.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Counseling Hours</h3>
                  <p className="text-sm text-muted-foreground mt-1">Set available time slots for student counseling directly from your dashboard.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <User className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Profile Management</h3>
                  <p className="text-sm text-muted-foreground mt-1">Update your contact number and profile picture.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Login Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-border/50 rounded-[24px] p-8 shadow-xl relative overflow-hidden"
          >
            <AnimatePresence mode="wait">
              
              {/* IDLE STATE */}
              {authState === "idle" && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-8"
                >
                  <div className="text-center">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <LogIn className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground">Sign In</h2>
                    <p className="text-muted-foreground mt-2 text-sm">
                      Please sign in with your official university email address to access the Faculty Zone.
                    </p>
                  </div>

                  <button
                    onClick={handleGoogleLogin}
                    className="w-full flex items-center justify-center gap-3 bg-foreground text-background py-4 rounded-xl font-bold hover:bg-foreground/90 transition-colors"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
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
                </motion.div>
              )}

              {/* LOADING & VERIFYING STATE */}
              {(authState === "loading" || authState === "verifying") && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex flex-col items-center justify-center py-12 space-y-6"
                >
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-6 h-6 bg-primary rounded-full animate-pulse" />
                    </div>
                  </div>
                  <div className="text-center">
                    <h3 className="text-lg font-bold text-foreground">
                      {authState === "loading" ? "Authenticating..." : "Verifying Faculty Status..."}
                    </h3>
                    <p className="text-muted-foreground text-sm mt-2">
                      Please wait a moment.
                    </p>
                  </div>
                </motion.div>
              )}

              {/* CONFIRM INITIAL STATE */}
              {authState === "confirm_initial" && matchedTeacher && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6 text-center"
                >
                  <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                    <CheckCircle2 className="w-10 h-10 text-green-500" />
                  </div>
                  
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Welcome, {matchedTeacher.name}!</h2>
                    <p className="text-muted-foreground mt-2">
                      We found your profile in the database. Please confirm your initial to proceed.
                    </p>
                  </div>

                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 my-6">
                    <p className="text-sm text-muted-foreground uppercase tracking-widest font-bold mb-1">Your Initial</p>
                    <p className="text-5xl font-black text-primary">{matchedTeacher.initial}</p>
                  </div>

                  <button
                    onClick={confirmAndProceed}
                    className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-4 rounded-xl font-bold hover:bg-primary/90 transition-colors group"
                  >
                    Yes, proceed to Dashboard
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                  
                  <button
                    onClick={() => {
                      signOut(auth);
                      setAuthState("idle");
                    }}
                    className="text-muted-foreground text-sm hover:text-foreground mt-4 underline"
                  >
                    Not you? Sign out
                  </button>
                </motion.div>
              )}

              {/* DENIED STATE */}
              {authState === "denied" && (
                <motion.div
                  key="denied"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="space-y-6 text-center"
                >
                  <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                    <XCircle className="w-10 h-10 text-red-500" />
                  </div>
                  
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Access Denied</h2>
                    <p className="text-muted-foreground mt-4 leading-relaxed">
                      Your email address was not found in our faculty database. <br />
                      If you are a faculty member, kindly contact the administrator to have your profile added.
                    </p>
                  </div>

                  <a
                    href="https://wa.me/mustakim.error"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 bg-[#25D366] text-white py-4 rounded-xl font-bold hover:bg-[#20bd5a] transition-colors mt-6"
                  >
                    <Phone className="w-5 h-5" />
                    Contact Admin on WhatsApp
                  </a>

                  <button
                    onClick={() => {
                      signOut(auth);
                      setAuthState("idle");
                      setErrorMsg("");
                    }}
                    className="text-muted-foreground text-sm hover:text-foreground mt-4 underline block w-full"
                  >
                    Try another account
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
