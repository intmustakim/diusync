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
    <div className="w-full max-w-[360px] sm:max-w-[400px]">
      {/* Main Deck Container */}
      <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 shadow-xs">
        {/* Top Header inside Deck */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[6px] bg-[var(--card-hover)] border border-[var(--border)] text-[var(--fg)] flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[var(--fg)]">DIUSync Q. Bank</h3>
              <p className="text-[11px] text-[var(--muted)] font-medium">Exam Archive Hub</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] text-[10px] font-bold bg-[var(--card-hover)] border border-[var(--border)] text-[var(--fg)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok)]" />
            Live & Free
          </span>
        </div>

        {/* Stat Highlights Grid */}
        <div className="grid grid-cols-3 gap-2 my-3.5">
          <div className="p-2.5 rounded-[12px] bg-[var(--sub)] border border-[var(--border)] text-center">
            <p className="text-base sm:text-lg font-bold text-[var(--fg)] tracking-tight font-mono tabular-nums">
              {papersCount.toLocaleString()}
            </p>
            <p className="text-[11px] font-medium text-[var(--muted)] mt-0.5">
              Papers
            </p>
          </div>

          <div className="p-2.5 rounded-[12px] bg-[var(--sub)] border border-[var(--border)] text-center">
            <p className="text-base sm:text-lg font-bold text-[var(--fg)] tracking-tight font-mono tabular-nums">
              {coursesCount}
            </p>
            <p className="text-[11px] font-medium text-[var(--muted)] mt-0.5">
              Courses
            </p>
          </div>

          <div className="p-2.5 rounded-[12px] bg-[var(--sub)] border border-[var(--border)] text-center">
            <p className="text-base sm:text-lg font-bold text-[var(--fg)] tracking-tight font-mono tabular-nums">
              {departmentsCount}
            </p>
            <p className="text-[11px] font-medium text-[var(--muted)] mt-0.5">
              Depts
            </p>
          </div>
        </div>

        {/* Exam Categories Quick Badges */}
        <div className="space-y-2 pt-1">
          <p className="text-xs font-semibold text-[var(--muted)]">
            Available Categories
          </p>
          
          <div className="grid grid-cols-2 gap-1.5 text-xs font-medium">
            <div className="flex items-center gap-2 p-2 rounded-[8px] bg-[var(--card-hover)] border border-[var(--border)] text-[var(--fg)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg)]" />
              <span>Midterm Exams</span>
            </div>

            <div className="flex items-center gap-2 p-2 rounded-[8px] bg-[var(--card-hover)] border border-[var(--border)] text-[var(--fg)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg)]" />
              <span>Final Exams</span>
            </div>

            <div className="flex items-center gap-2 p-2 rounded-[8px] bg-[var(--card-hover)] border border-[var(--border)] text-[var(--fg)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg)]" />
              <span>Quizzes & CTs</span>
            </div>

            <div className="flex items-center gap-2 p-2 rounded-[8px] bg-[var(--card-hover)] border border-[var(--border)] text-[var(--fg)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg)]" />
              <span>Lab Finals</span>
            </div>
          </div>
        </div>

        {/* Bottom micro-footer */}
        <div className="mt-3.5 pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-[var(--ok)]" />
            Verified exam papers
          </span>
          <span className="font-medium">DIUSync</span>
        </div>
      </div>
    </div>
  );
}
