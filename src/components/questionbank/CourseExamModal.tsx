"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, Search, FileText, ArrowRight, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Course, QuestionSummary } from "@/lib/questionbank";

interface CourseExamModalProps {
  course: Course | null;
  onClose: () => void;
  onSelectQuestion: (question: QuestionSummary) => void;
  initialExamType?: string;
  initialSemester?: string;
}

export function CourseExamModal({
  course,
  onClose,
  onSelectQuestion,
  initialExamType = "All",
  initialSemester = "All",
}: CourseExamModalProps) {
  const [questions, setQuestions] = useState<QuestionSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState<string>(initialExamType);

  useEffect(() => {
    if (initialExamType) setFilterType(initialExamType);
  }, [initialExamType]);

  useEffect(() => {
    if (!course) return;

    setLoading(true);
    fetch(`/api/questionbank/courses/${course.id}`)
      .then(async (res) => {
        if (!res.ok) {
          // Fallback direct course query
          const fb = await fetch(`https://ourdiu.com/api/v1/questions?courseId=${course.id}&pageSize=50`);
          return fb.json();
        }
        return res.json();
      })
      .then((data) => {
        setQuestions(data.items || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load course exams:", err);
        setLoading(false);
      });
  }, [course]);

  if (!course) return null;

  const examTypes = ["All", ...Array.from(new Set(questions.map((q) => q.examType?.name).filter(Boolean)))];

  const filteredQuestions = filterType === "All"
    ? questions
    : questions.filter((q) => q.examType?.name === filterType);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/60">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          className="relative w-full max-w-2xl bg-card border border-border rounded-[18px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 sm:p-6 border-b border-border">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-[8px] bg-muted border border-border text-foreground">
                  {course.departmentShortName || "DIU"}
                </span>
                <span className="text-xs text-muted-foreground font-medium">
                  {course.departmentName}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-foreground tracking-tight font-display">
                {course.name}
              </h3>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-[8px] hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Exam Type Filter Pills */}
          {examTypes.length > 2 && (
            <div className="flex items-center gap-1.5 px-5 sm:px-6 py-3 border-b border-border overflow-x-auto bg-muted/30">
              {examTypes.map((type) => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-3 py-1 rounded-[8px] text-xs font-semibold shrink-0 transition-colors ${
                    filterType === type
                      ? "bg-foreground text-background"
                      : "bg-muted border border-border text-foreground hover:bg-muted/80"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          )}

          {/* Body: Questions List */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-2.5">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin text-foreground" />
                <p className="text-xs font-medium">Loading question papers...</p>
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <p className="text-xs font-medium">No question papers found for this course yet.</p>
              </div>
            ) : (
              filteredQuestions.map((q) => (
                <button
                  key={q.id}
                  onClick={() => {
                    onSelectQuestion(q);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-3.5 sm:p-4 rounded-[12px] border border-border bg-card hover:bg-muted/40 transition-all text-left group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-[8px] bg-muted border border-border text-foreground flex items-center justify-center font-bold text-xs shrink-0">
                      {q.examType?.name?.charAt(0) || "Q"}
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-foreground group-hover:text-foreground transition-colors">
                        {q.examType?.name} Examination
                      </h4>
                      <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                        {q.semester?.name} · {q.submissionCounts?.published || 1} {q.submissionCounts?.published === 1 ? "paper" : "papers"} available
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-foreground font-semibold text-xs shrink-0 pl-2">
                    <span>Read Paper</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
