"use client";

import { motion } from "framer-motion";
import { GraduationCap, BookOpen, Layers, Award, Sparkles, CheckCircle, FileText } from "lucide-react";

interface AcademicStatsDeckProps {
  papersCount?: number;
  departmentsCount?: number;
  coursesCount?: number;
}

export function AcademicStatsDeck({
  papersCount = 2730,
  departmentsCount = 14,
  coursesCount = 293,
}: AcademicStatsDeckProps) {
  return (
    <div className="relative w-full max-w-[360px] sm:max-w-[400px]">
      {/* Ambient background glow */}
      <div className="absolute -inset-2 bg-gradient-to-r from-primary/20 via-blue-500/15 to-indigo-500/20 rounded-3xl blur-2xl opacity-60 dark:opacity-40" />

      {/* Main Glass Deck Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative rounded-3xl border border-border/80 bg-card/85 dark:bg-[#12131A]/90 p-5 sm:p-6 backdrop-blur-xl shadow-xl overflow-hidden"
      >
        {/* Subtle decorative grid lines */}
        <div className="absolute inset-0 bg-[radial-gradient(#6366F1_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

        {/* Top Header inside Deck */}
        <div className="flex items-center justify-between pb-4 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">DIUSync Q. Bank</h3>
              <p className="text-[11px] text-muted-foreground font-medium">Exam Archive Hub</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live & Free
          </span>
        </div>

        {/* Stat Highlights Grid */}
        <div className="grid grid-cols-3 gap-2.5 my-4">
          <div className="p-3 rounded-2xl bg-muted/40 dark:bg-white/[0.03] border border-border/50 text-center">
            <p className="text-lg sm:text-xl font-black text-foreground tracking-tight">
              {papersCount.toLocaleString()}
            </p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-0.5">
              Papers
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-muted/40 dark:bg-white/[0.03] border border-border/50 text-center">
            <p className="text-lg sm:text-xl font-black text-primary tracking-tight">
              {coursesCount}
            </p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-0.5">
              Courses
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-muted/40 dark:bg-white/[0.03] border border-border/50 text-center">
            <p className="text-lg sm:text-xl font-black text-foreground tracking-tight">
              {departmentsCount}
            </p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-0.5">
              Depts
            </p>
          </div>
        </div>

        {/* Exam Categories Quick Badges */}
        <div className="space-y-2 pt-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Available Exam Categories
          </p>
          
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            <div className="flex items-center gap-2 p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>Midterm Exams</span>
            </div>

            <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              <span className="w-2 h-2 rounded-full bg-purple-500" />
              <span>Final Exams</span>
            </div>

            <div className="flex items-center gap-2 p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Quizzes & CTs</span>
            </div>

            <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Lab Finals</span>
            </div>
          </div>
        </div>

        {/* Bottom micro-footer */}
        <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Verified exam papers
          </span>
          <span className="font-medium">DIUSync Portal</span>
        </div>
      </motion.div>
    </div>
  );
}
