"use client";

import { motion } from "framer-motion";
import { Clock, FileText, ArrowUpRight } from "lucide-react";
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
            <span className="p-1 rounded-md bg-blue-500/10 text-blue-500">
              <Clock className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Latest Additions
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            Recently Archived Question Papers
          </h2>
        </div>

        {onSeeAll && (
          <button
            onClick={onSeeAll}
            className="text-xs sm:text-sm font-semibold text-primary hover:underline"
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
              whileHover={{ y: -3 }}
              onClick={() => onSelectQuestion(q)}
              className="cursor-pointer group flex items-center justify-between p-4 rounded-2xl border border-border/80 bg-card/60 hover:bg-card hover:border-primary/40 shadow-xs hover:shadow-md transition-all duration-200"
            >
              {/* Left Side: Avatar Badge + Title & Meta */}
              <div className="flex items-center gap-3.5 min-w-0">
                {/* Styled Badge */}
                <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-primary/15 to-indigo-500/10 text-primary font-black text-base shrink-0 shadow-xs border border-primary/20 group-hover:scale-105 transition-transform">
                  {initial}
                </div>

                {/* Details */}
                <div className="min-w-0 pr-2">
                  <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    {q.course?.name}
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 truncate font-medium">
                    <span className="font-semibold text-foreground/80">{dept}</span>
                    <span>·</span>
                    <span>{exam}</span>
                    <span>·</span>
                    <span className="text-primary/90 font-medium">{sem}</span>
                  </div>
                </div>
              </div>

              {/* Right Side: Paper Count */}
              <div className="flex items-center gap-1.5 shrink-0 pl-2 text-xs font-semibold px-2.5 py-1 rounded-xl bg-muted/60 text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 transition-colors">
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
