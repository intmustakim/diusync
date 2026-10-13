"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Star,
  Send,
  CheckCircle2,
  Sparkles,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { dbWrite } from "@/lib/db";
import type { Department } from "@/lib/departments";
import type { FeedbackCategory, FeedbackRole } from "@/lib/types";

const CATEGORIES: { id: FeedbackCategory; label: string; icon: string }[] = [
  { id: "feature", label: "Feature Request", icon: "✨" },
  { id: "bug", label: "Bug Report", icon: "🐞" },
  { id: "appreciation", label: "Appreciation", icon: "❤️" },
  { id: "suggestion", label: "Suggestion", icon: "💡" },
  { id: "uiux", label: "UI / UX Design", icon: "🎨" },
  { id: "other", label: "General Feedback", icon: "💬" },
];

const RATING_EMOJIS = [
  { rating: 1, emoji: "😡", text: "Poor & frustrating" },
  { rating: 2, emoji: "😕", text: "Needs improvement" },
  { rating: 3, emoji: "😐", text: "Decent / Average" },
  { rating: 4, emoji: "😊", text: "Great experience!" },
  { rating: 5, emoji: "🤩", text: "Awesome & loved it!" },
];

interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: Department[];
  onSubmittedSuccess?: () => void;
}

export function FeedbackModal({
  open,
  onOpenChange,
  departments,
  onSubmittedSuccess,
}: FeedbackModalProps) {
  const isMobile = useIsMobile();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Form states
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formStudentId, setFormStudentId] = useState("");
  const [formDept, setFormDept] = useState("SWE");
  const [formRole, setFormRole] = useState<FeedbackRole>("student");
  const [formCategory, setFormCategory] = useState<FeedbackCategory>("appreciation");
  const [formRating, setFormRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const activeRating = hoverRating !== null ? hoverRating : formRating;
  const ratingDetails = RATING_EMOJIS[activeRating - 1] || RATING_EMOJIS[4];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formTitle.trim() || !formMessage.trim()) {
      toast.error("Please fill in your name, title, and feedback message.");
      return;
    }

    setSubmitting(true);
    try {
      await dbWrite.saveFeedback({
        name: formName.trim(),
        email: formEmail.trim() || undefined,
        studentId: formStudentId.trim() || undefined,
        department: formDept,
        role: formRole,
        category: formCategory,
        rating: formRating,
        title: formTitle.trim(),
        message: formMessage.trim(),
        status: "pending",
        createdAt: Date.now(),
      });

      setSubmitted(true);
      toast.success("Feedback submitted! It will appear on the wall once approved by admins.");
      if (onSubmittedSuccess) onSubmittedSuccess();
    } catch {
      toast.error("Failed to submit feedback. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setFormTitle("");
    setFormMessage("");
    onOpenChange(false);
  };

  const formBody = (
    <div className="space-y-5">
      {submitted ? (
        <div className="py-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto ring-8 ring-emerald-500/5 shadow-inner">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
            Feedback Received with Thanks!
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Thank you, <span className="font-bold text-foreground">{formName}</span>! Your review has been submitted to the admin team. Once approved, it will appear publicly on the Community Wall!
          </p>
          <div className="pt-3 flex items-center justify-center gap-3">
            <button
              onClick={() => {
                setSubmitted(false);
                setFormTitle("");
                setFormMessage("");
              }}
              className="px-4 py-2 rounded-xl border border-border bg-secondary text-xs font-semibold text-foreground hover:bg-secondary/80 transition-colors"
            >
              Submit Another
            </button>
            <button
              onClick={resetForm}
              className="px-5 py-2 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          {/* 1. Star Rating Picker */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-secondary/50 border border-border/60 space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Rate your DIU Sync experience *
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    onClick={() => setFormRating(star)}
                    className="p-1 rounded-lg hover:scale-125 transition-transform duration-150 focus:outline-none"
                    aria-label={`Rate ${star} star`}
                  >
                    <Star
                      className={`h-6 w-6 sm:h-7 sm:w-7 transition-colors ${
                        star <= activeRating
                          ? "fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]"
                          : "text-muted-foreground/30 hover:text-amber-400/50"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-card border border-border/60 text-xs font-bold text-foreground shadow-xs self-start sm:self-auto">
                <span className="text-base">{ratingDetails.emoji}</span>
                <span>{ratingDetails.text}</span>
              </div>
            </div>
          </div>

          {/* 2. Feedback Category Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Category *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const isSelected = formCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFormCategory(cat.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all text-left ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary shadow-xs scale-[1.02]"
                        : "bg-secondary/40 border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary"
                    }`}
                  >
                    <span className="text-base">{cat.icon}</span>
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. User Identity Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Your Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Mustakim Rahman"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Department *
              </label>
              <select
                value={formDept}
                onChange={(e) => setFormDept(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.shortName || d.id.toUpperCase()}>
                    {d.shortName || d.id.toUpperCase()} — {d.name}
                  </option>
                ))}
                <option value="General">Other / General</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Student ID (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 231-35-123"
                value={formStudentId}
                onChange={(e) => setFormStudentId(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Your Role
              </label>
              <select
                value={formRole}
                onChange={(e) => setFormRole(e.target.value as FeedbackRole)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
              >
                <option value="student">Student</option>
                <option value="cr">Class Representative (CR)</option>
                <option value="faculty">Faculty Member</option>
                <option value="alumni">Alumni</option>
                <option value="visitor">Visitor</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Email Address (Optional — for follow-up replies)
            </label>
            <input
              type="email"
              placeholder="e.g. mustakim@diu.edu.bd"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
            />
          </div>

          {/* 4. Subject and Message */}
          <div className="space-y-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Feedback Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 'Class routine matching saved my semester!'"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Your Message / Suggestion *
              </label>
              <span className="text-[10px] text-muted-foreground">
                {formMessage.length}/1000
              </span>
            </div>
            <textarea
              rows={4}
              required
              maxLength={1000}
              placeholder="Tell us what you loved, what broke, or what new feature would make your campus routine life 10x easier..."
              value={formMessage}
              onChange={(e) => setFormMessage(e.target.value)}
              className="w-full rounded-xl border border-border bg-background p-3 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs leading-relaxed"
            />
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[10px] text-muted-foreground">
              🛡️ Verified reviews appear publicly with your department badge.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-xs sm:text-sm font-bold text-primary-foreground hover:opacity-90 transition-all shadow-md shadow-primary/20 disabled:opacity-50 shrink-0"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Submit Feedback</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );

  if (!mounted) return null;

  // Mobile: Bottom Drawer Modal
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92vh] flex flex-col bg-card border-border/80">
          <DrawerHeader className="text-left border-b border-border/40 pb-3 px-5 pt-3">
            <DrawerTitle className="text-lg font-bold text-foreground">
              Share Your Feedback &amp; Review
            </DrawerTitle>
            <DrawerDescription className="text-xs text-muted-foreground">
              Help us shape the future of DIU Sync for all students.
            </DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-5 py-4 pb-8 flex-1">
            {formBody}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: Centered Popup Modal (Dialog)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] flex flex-col overflow-hidden rounded-3xl p-0 bg-card border-border/80 shadow-2xl">
        <DialogHeader className="text-left border-b border-border/40 p-6 pb-4">
          <DialogTitle className="text-xl font-extrabold text-foreground tracking-tight">
            Share Your Feedback &amp; Review
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
            Help us shape the future of DIU Sync. Your review will be featured publicly once verified by our team.
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto p-6 sm:p-8 pt-4 flex-1">
          {formBody}
        </div>
      </DialogContent>
    </Dialog>
  );
}
