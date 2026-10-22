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
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                Recently Viewed Papers
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/15 text-primary">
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
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border border-border/80 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-muted-foreground transition-all"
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
                className="group relative block p-4 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 transition-all shadow-xs hover:shadow-md hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary">
                    {item.departmentShortName || "DIU"}
                  </span>
                  {item.examTypeName && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-muted text-foreground">
                      {item.examTypeName}
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1 mb-1">
                  {item.courseName}
                </h3>

                <div className="flex items-center justify-between text-xs text-muted-foreground mt-3 pt-2.5 border-t border-border/50">
                  <span className="flex items-center gap-1 text-[11px]">
                    <Calendar className="w-3 h-3" />
                    <span>{item.semesterName || "Semester Exam"}</span>
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-primary font-bold text-[11px] group-hover:translate-x-1 transition-transform">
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
