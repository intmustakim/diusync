"use client";

import { motion } from "framer-motion";
import { Clock, FileText } from "lucide-react";
import { QuestionSummary } from "@/lib/questionbank";

interface RecentlyAddedSectionProps {
  questions: QuestionSummary[];
  onSelectQuestion: (question: QuestionSummary) => void;
  onSeeAll?: () => void;
}

export function RecentlyAddedSection({
  questions,
  onSelectQuestion,
  onSeeAll,
}: RecentlyAddedSectionProps) {
  if (!questions || questions.length === 0) return null;

  return (
    <section className="w-full pt-8 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded-[6px] bg-muted border border-border text-foreground">
              <Clock className="w-3.5 h-3.5" />
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Latest Additions
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-display">
            Recently Archived Question Papers
          </h2>
        </div>

        {onSeeAll && (
          <button
            onClick={onSeeAll}
            className="text-xs sm:text-sm font-semibold text-foreground hover:underline"
          >
            See all
          </button>
        )}
      </div>

      {/* Grid: 3 columns on large, 2 columns on md, 1 column on mobile */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {questions.slice(0, 6).map((q, index) => {
          const dept = q.department?.shortName || "DIU";
          const exam = q.examType?.name || "Exam";
          const sem = q.semester?.name || "Fall 26";
          const papersCount = q.submissionCounts?.published || 1;
          const initial = q.course?.name?.charAt(0) || "Q";

          return (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              onClick={() => onSelectQuestion(q)}
              className="cursor-pointer group flex items-center justify-between p-4 rounded-[18px] border border-border bg-card hover:border-foreground/30 transition-all"
            >
              {/* Left Side: Avatar Badge + Title & Meta */}
              <div className="flex items-center gap-3.5 min-w-0">
                {/* Styled Badge */}
                <div className="flex items-center justify-center w-10 h-10 rounded-[8px] bg-muted border border-border text-foreground font-bold text-sm shrink-0">
                  {initial}
                </div>

                {/* Details */}
                <div className="min-w-0 pr-2">
                  <h4 className="text-xs sm:text-sm font-semibold text-foreground group-hover:text-foreground transition-colors truncate">
                    {q.course?.name}
                  </h4>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5 truncate font-medium">
                    <span className="font-semibold text-foreground">{dept}</span>
                    <span>·</span>
                    <span>{exam}</span>
                    <span>·</span>
                    <span>{sem}</span>
                  </div>
                </div>
              </div>

              {/* Right Side: Paper Count */}
              <div className="flex items-center gap-1.5 shrink-0 pl-2 text-xs font-medium px-2.5 py-1 rounded-[8px] bg-muted border border-border text-muted-foreground">
                <FileText className="w-3.5 h-3.5" />
                <span>{papersCount} {papersCount === 1 ? "copy" : "copies"}</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
