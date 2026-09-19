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
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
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
            onValue(facultyRef, (snap) => {
              if (snap.exists()) {
                setFaculty({ id, ...snap.val() });
              }
            });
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

    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem("faculty_teacher_id");
    router.push("/faculty/login");
  };

  if (loading || !faculty) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center pt-20">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <h2 className="text-xl font-bold">Loading Faculty Zone...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-0 pb-24">
      <div className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black text-foreground">Faculty Dashboard</h1>
            <p className="text-muted-foreground mt-1">Manage your profile, routine, and availability.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Profile & Counseling */}
          <div className="lg:col-span-4 space-y-8">
            <FacultyProfileCard faculty={faculty} />
            <CounselingManager faculty={faculty} />
          </div>

          {/* Right Column: Routine Manager */}
          <div className="lg:col-span-8">
            <FacultyRoutineManager faculty={faculty} />
          </div>
        </div>

        {/* Logout Button */}
        <div className="mt-12 flex justify-center lg:justify-start">
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 bg-red-500/10 text-red-500 px-6 py-3 rounded-xl font-bold hover:bg-red-500/20 transition-colors w-full lg:w-auto"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>

      </div>
    </div>
  );
}
