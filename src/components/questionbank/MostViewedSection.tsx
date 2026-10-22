"use client";

import { motion } from "framer-motion";
import { TrendingUp, ArrowRight, Eye, Calendar, Sparkles } from "lucide-react";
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
            <span className="p-1 rounded-md bg-amber-500/10 text-amber-500">
              <TrendingUp className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Student Favorites
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            Trending & Highly Practiced Exams
          </h2>
        </div>

        {onSeeAll && (
          <button
            onClick={onSeeAll}
            className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1"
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

          const isMidterm = examTypeName.toLowerCase().includes("mid");
          const isFinal = examTypeName.toLowerCase().includes("fin");

          const accentGradient = isFinal
            ? "from-purple-500 to-indigo-600"
            : isMidterm
            ? "from-blue-500 to-cyan-500"
            : "from-amber-500 to-orange-500";

          return (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -5 }}
              onClick={() => onSelectQuestion(q)}
              className="cursor-pointer group relative overflow-hidden rounded-3xl p-5 border border-border/80 bg-card/70 hover:bg-card hover:border-primary/50 shadow-xs hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 flex flex-col justify-between min-h-[180px]"
            >
              {/* Top Accent Stripe */}
              <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${accentGradient} opacity-80 group-hover:opacity-100 transition-opacity`} />

              <div>
                {/* Meta Tags Bar */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    isFinal
                      ? "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                      : isMidterm
                      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  }`}>
                    {examTypeName}
                  </span>

                  <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {semesterName}
                  </span>
                </div>

                {/* Course Title */}
                <h3 className="text-base sm:text-lg font-black tracking-tight text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                  {q.course?.name}
                </h3>
              </div>

              {/* Bottom Footer Info */}
              <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-bold text-foreground">
                    {deptName}
                  </span>
                  <span className="flex items-center gap-1 text-[11px]">
                    <Eye className="w-3 h-3 text-muted-foreground" />
                    {views} views
                  </span>
                </span>

                <span className="font-bold text-primary group-hover:translate-x-1 transition-transform flex items-center gap-1 text-[11px]">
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
