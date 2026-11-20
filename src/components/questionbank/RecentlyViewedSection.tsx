"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History, Trash2, ArrowRight, FileText, Calendar, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface RecentQuestionItem {
  id: number | string;
  courseName: string;
  departmentShortName?: string;
  examTypeName?: string;
  semesterName?: string;
  viewedAt: number;
}

const STORAGE_KEY = "diusync_qb_recent_questions";

export function saveRecentQuestion(item: Omit<RecentQuestionItem, "viewedAt">) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    let list: RecentQuestionItem[] = raw ? JSON.parse(raw) : [];
    // Remove if already exists to push to front
    list = list.filter((q) => String(q.id) !== String(item.id));
    list.unshift({ ...item, viewedAt: Date.now() });
    // Keep last 10
    list = list.slice(0, 10);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.error("Failed to save recent question to localStorage:", e);
  }
}

export function RecentlyViewedSection({
  onSelectQuestion,
}: {
  onSelectQuestion?: (id: number | string) => void;
}) {
  const [recentItems, setRecentItems] = useState<RecentQuestionItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const list: RecentQuestionItem[] = JSON.parse(raw);
        setRecentItems(list);
      }
    } catch (e) {}
  }, []);

  const clearHistory = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      setRecentItems([]);
    } catch (e) {}
  };

  if (!mounted || recentItems.length === 0) {
    return null;
  }

  return (
    <section className="pt-8 pb-10">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[8px] bg-muted border border-border text-foreground flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight font-display">
                Recently Viewed Papers
              </h2>
              <span className="px-2 py-0.5 rounded-[8px] text-[10px] font-semibold bg-muted border border-border text-foreground">
                History
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Resume questions you recently studied on DIUSync Q. Bank
            </p>
          </div>
        </div>

        <button
          onClick={clearHistory}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-[8px] border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
          title="Clear recent history"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Clear</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        <AnimatePresence>
          {recentItems.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: idx * 0.04 }}
            >
              <Link
                href={`/questionbank/${item.id}`}
                onClick={(e) => {
                  if (onSelectQuestion) {
                    e.preventDefault();
                    onSelectQuestion(item.id);
                  }
                }}
                className="group relative block p-4 rounded-[18px] border border-border bg-card hover:border-foreground/30 transition-all"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[8px] bg-muted border border-border text-foreground">
                    {item.departmentShortName || "DIU"}
                  </span>
                  {item.examTypeName && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[8px] bg-muted/60 text-muted-foreground border border-border/50">
                      {item.examTypeName}
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-sm text-foreground group-hover:text-foreground transition-colors line-clamp-1 mb-1">
                  {item.courseName}
                </h3>

                <div className="flex items-center justify-between text-xs text-muted-foreground mt-3 pt-2.5 border-t border-border">
                  <span className="flex items-center gap-1 text-[11px] font-medium">
                    <Calendar className="w-3 h-3 text-muted-foreground" />
                    <span>{item.semesterName || "Semester Exam"}</span>
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-foreground font-semibold text-[11px] group-hover:translate-x-0.5 transition-transform">
                    <span>Open</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
