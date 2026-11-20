"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { ref, get, onValue } from "firebase/database";
import { Teacher } from "@/lib/types";
import { LogOut, User, Loader2 } from "lucide-react";
import { signOut } from "firebase/auth";
import FacultyProfileCard from "@/components/faculty/FacultyProfileCard";
import FacultyRoutineManager from "@/components/faculty/FacultyRoutineManager";
import CounselingManager from "@/components/faculty/CounselingManager";

export default function FacultyDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [faculty, setFaculty] = useState<Teacher | null>(null);

  useEffect(() => {
    let unsubscribeFaculty: (() => void) | undefined;
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (unsubscribeFaculty) {
        unsubscribeFaculty();
        unsubscribeFaculty = undefined;
      }
      if (!user || !user.email) {
        router.replace("/faculty/login");
        return;
      }

      // Fetch teacher by email
      const teachersRef = ref(db, "teachers");
      get(teachersRef).then((snapshot) => {
        if (snapshot.exists()) {
          const teachersData = snapshot.val();
          const matched = Object.entries(teachersData).find(
            ([_, t]: [string, any]) => t.email && t.email.toLowerCase() === user.email!.toLowerCase()
          );

          if (matched) {
            const [id, data] = matched;
            setFaculty({ id, ...(data as any) });
            
            // Set up real-time listener for this specific faculty's updates
            const facultyRef = ref(db, `teachers/${id}`);
            unsubscribeFaculty = onValue(
              facultyRef,
              (snap) => {
                if (snap.exists()) {
                  setFaculty({ id, ...snap.val() });
                }
              },
              (err) => {
                console.warn("Faculty listener error:", err);
              }
            );
            setLoading(false);
          } else {
            // Not a valid faculty
            router.replace("/faculty/login");
          }
        } else {
          router.replace("/faculty/login");
        }
      }).catch((err) => {
        console.error(err);
        router.replace("/faculty/login");
      });
    });

    return () => {
      unsubscribe();
      if (unsubscribeFaculty) unsubscribeFaculty();
    };
  }, [router]);

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem("faculty_teacher_id");
    router.push("/faculty/login");
  };

  if (loading || !faculty) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center pt-20">
        <Loader2 className="w-8 h-8 animate-spin text-foreground mb-3" />
        <h2 className="text-lg font-bold font-display text-foreground">Loading Faculty Zone...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] flex flex-col items-center pt-0 pb-10">
      <div className="w-full max-w-7xl mx-auto px-4 py-8 sm:py-10">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-[var(--border)]">
          <div>
            <span className="inline-block text-[11px] font-bold tracking-[0.14em] uppercase text-[var(--muted)] mb-1">
              Faculty Workspace
            </span>
            <h1 className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
              Faculty Dashboard
            </h1>
            <p className="text-[var(--muted)] text-sm mt-1">Manage your profile, routine, and availability.</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-xs sm:text-sm font-medium text-rose-500 hover:bg-rose-500/10 transition-colors w-fit"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Profile & Counseling */}
          <div className="lg:col-span-5 space-y-6">
            <FacultyProfileCard faculty={faculty} />
            <CounselingManager faculty={faculty} />
          </div>

          {/* Right Column: Routine Manager */}
          <div className="lg:col-span-7">
            <FacultyRoutineManager faculty={faculty} />
          </div>
        </div>
      </div>
    </div>
  );
}
