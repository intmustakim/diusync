"use client";

import { motion } from "framer-motion";
import { TrendingUp, ArrowRight, Eye, Calendar } from "lucide-react";
import { QuestionSummary } from "@/lib/questionbank";

interface MostViewedSectionProps {
  questions: QuestionSummary[];
  onSelectQuestion: (question: QuestionSummary) => void;
  onSeeAll?: () => void;
}

export function MostViewedSection({
  questions,
  onSelectQuestion,
  onSeeAll,
}: MostViewedSectionProps) {
  if (!questions || questions.length === 0) return null;

  return (
    <section className="w-full pt-8 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded-[6px] bg-muted border border-border text-foreground">
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Student Favorites
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-display">
            Trending & Highly Practiced Exams
          </h2>
        </div>

        {onSeeAll && (
          <button
            onClick={onSeeAll}
            className="text-xs sm:text-sm font-semibold text-foreground hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {questions.slice(0, 4).map((q, index) => {
          const views = q.viewsToday ?? q.viewCount ?? 30;
          const semesterName = q.semester?.name || "Summer 26";
          const examTypeName = q.examType?.name || "Midterm";
          const deptName = q.department?.shortName || "CSE";

          return (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              onClick={() => onSelectQuestion(q)}
              className="cursor-pointer group relative rounded-[18px] p-5 border border-border bg-card hover:border-foreground/30 transition-all flex flex-col justify-between min-h-[170px]"
            >
              <div>
                {/* Meta Tags Bar */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[8px] bg-muted border border-border text-foreground">
                    {examTypeName}
                  </span>

                  <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {semesterName}
                  </span>
                </div>

                {/* Course Title */}
                <h3 className="text-sm sm:text-base font-bold tracking-tight text-foreground group-hover:text-foreground transition-colors line-clamp-2 leading-snug">
                  {q.course?.name}
                </h3>
              </div>

              {/* Bottom Footer Info */}
              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded-[6px] bg-muted border border-border text-[10px] font-semibold text-foreground">
                    {deptName}
                  </span>
                  <span className="flex items-center gap-1 text-[11px]">
                    <Eye className="w-3 h-3 text-muted-foreground" />
                    {views} views
                  </span>
                </span>

                <span className="font-semibold text-foreground group-hover:translate-x-0.5 transition-transform flex items-center gap-1 text-[11px]">
                  <span>View</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
