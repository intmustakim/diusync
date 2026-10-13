"use client";

import { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquareHeart,
  Star,
  CheckCircle2,
  HelpCircle,
  Bug,
  Sparkles,
  ExternalLink,
  Search,
  ShieldCheck,
  Pin,
  MessageCircle,
  Mail,
  Phone,
  Copy,
  Check,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { PageLoader } from "@/components/PageLoader";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { useTrackVisit } from "@/lib/analytics";
import { useDepartments, useFeedbacks, useSiteConfig } from "@/lib/db";
import { DEFAULT_FEEDBACK_CONFIG } from "@/lib/defaults";
import type { FeedbackCategory } from "@/lib/types";
import { FeedbackModal } from "@/components/feedback/FeedbackModal";

const CATEGORIES: { id: FeedbackCategory; label: string; icon: string; color: string }[] = [
  { id: "feature", label: "Feature Request", icon: "✨", color: "bg-blue-500/10 text-blue-500 border-blue-500/30" },
  { id: "bug", label: "Bug Report", icon: "🐞", color: "bg-rose-500/10 text-rose-500 border-rose-500/30" },
  { id: "appreciation", label: "Appreciation", icon: "❤️", color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30" },
  { id: "suggestion", label: "Suggestion", icon: "💡", color: "bg-amber-500/10 text-amber-500 border-amber-500/30" },
  { id: "uiux", label: "UI / UX Design", icon: "🎨", color: "bg-purple-500/10 text-purple-500 border-purple-500/30" },
  { id: "other", label: "General Feedback", icon: "💬", color: "bg-slate-500/10 text-slate-400 border-slate-500/30" },
];

const FAQ_ITEMS = [
  {
    q: "How does my feedback get published on this wall?",
    a: "When you submit a review or suggestion, our maintainer team conducts a quick review to ensure respectful community guidelines and protect private info. Once approved, it immediately appears on the Community Wall with your department badge!",
  },
  {
    q: "How frequently is the routine data synchronized with university sheets?",
    a: "Whenever university authorities publish updated sheets (Excel/PDF) for SWE, CSE, BBA, EEE, or other departments, our algorithmic parsing engine processes the new routine and pushes live updates within minutes.",
  },
  {
    q: "Can I report a wrong room number or teacher conflict directly?",
    a: "Yes! You can either select 'Bug Report' on the feedback popup or contact our maintainer desk directly via WhatsApp/Telegram. Include your batch and section so we can correct it instantly.",
  },
  {
    q: "How can Class Representatives (CRs) update their section schedule?",
    a: "CRs have access to our specialized CR portal. Simply click Login in the top header and select 'Login as CR' to request CR verification or submit custom adjustments for your section.",
  },
  {
    q: "Is DIU Sync an official university application?",
    a: "DIU Sync is an independent student-led open-source initiative built for the Daffodil International University student community. We are not officially affiliated with university administration, but we process official routine documents with 100% data fidelity.",
  },
];

export default function FeedbackPage() {
  useTrackVisit();
  const { config, loading: configLoading } = useSiteConfig();
  const { departments, loading: deptLoading } = useDepartments();
  // Fetch only approved feedbacks for public showcase
  const { feedbacks: approvedFeedbacks, loading: feedbacksLoading } = useFeedbacks(true);

  const fbConfig = useMemo(() => ({
    ...DEFAULT_FEEDBACK_CONFIG,
    ...(config?.feedback || {}),
  }), [config?.feedback]);

  const initialLoading = configLoading || deptLoading || feedbacksLoading;
  const isLoading = useMinLoadingTime(initialLoading);

  // Modal state (opens Dialog on Desktop, Drawer on Mobile)
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Community Wall Filter & Search
  const [wallCategoryFilter, setWallCategoryFilter] = useState<string>("all");
  const [wallSearchQuery, setWallSearchQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const supportSectionRef = useRef<HTMLDivElement>(null);

  // Calculate live rating stats from approved feedbacks
  const stats = useMemo(() => {
    const total = approvedFeedbacks.length;
    if (total === 0) {
      return { total: 0, avg: "5.0", fiveStars: 0, happyPercent: 100 };
    }
    const sum = approvedFeedbacks.reduce((acc, f) => acc + (f.rating || 5), 0);
    const avg = (sum / total).toFixed(1);
    const fiveStars = approvedFeedbacks.filter((f) => f.rating === 5).length;
    const happy = approvedFeedbacks.filter((f) => (f.rating || 5) >= 4).length;
    const happyPercent = Math.round((happy / total) * 100);
    return { total, avg, fiveStars, happyPercent };
  }, [approvedFeedbacks]);

  // Filtered approved feedbacks
  const filteredFeedbacks = useMemo(() => {
    return approvedFeedbacks.filter((item) => {
      if (wallCategoryFilter === "5-star") {
        if (item.rating !== 5) return false;
      } else if (wallCategoryFilter === "with-reply") {
        if (!item.adminReply) return false;
      } else if (wallCategoryFilter !== "all" && item.category !== wallCategoryFilter) {
        return false;
      }

      if (wallSearchQuery.trim()) {
        const q = wallSearchQuery.toLowerCase();
        const matchesName = item.name?.toLowerCase().includes(q);
        const matchesTitle = item.title?.toLowerCase().includes(q);
        const matchesMessage = item.message?.toLowerCase().includes(q);
        const matchesDept = item.department?.toLowerCase().includes(q);
        if (!matchesName && !matchesTitle && !matchesMessage && !matchesDept) {
          return false;
        }
      }

      return true;
    });
  }, [approvedFeedbacks, wallCategoryFilter, wallSearchQuery]);

  const scrollToSupport = () => {
    supportSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCopyEmail = () => {
    const email = config.contact?.email || config.contact?.receiveEmail || "support@diusync.com";
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    toast.success("Support email copied to clipboard!");
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="relative min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 selection:text-primary">
      {/* Background SVG Grid & Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] sm:w-[950px] h-[360px] bg-gradient-to-b from-primary/15 via-blue-500/5 to-transparent blur-3xl rounded-full" />
        <svg
          className="absolute inset-0 h-full w-full stroke-neutral-900/[0.06] dark:stroke-white/[0.08] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_20%,transparent_90%)]"
          aria-hidden="true"
        >
          <defs>
            <pattern id="feedback-grid" width="80" height="80" patternUnits="userSpaceOnUse">
              <path d="M 80 0 L 0 0 0 80" fill="none" strokeWidth="1" strokeDasharray="2 3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#feedback-grid)" />
        </svg>
      </div>

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-14 pb-20">
        {/* ===================== HERO SECTION ===================== */}
        <section className="text-center max-w-3xl mx-auto space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary shadow-xs backdrop-blur-md uppercase tracking-wider"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            <span>{fbConfig.heroBadge || "Community Voice & Support Desk"}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15]"
          >
            {fbConfig.pageTitle || "Support & Community Feedback"}
            <span className="block mt-1.5 text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500">
              Built with Students, for Students.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
            className="text-sm sm:text-base text-muted-foreground/90 max-w-2xl mx-auto leading-relaxed"
          >
            {fbConfig.pageSubtitle || "Have a brilliant suggestion, routine correction, or feature request? Leave your review below or get in touch with our student support maintainers."}
          </motion.p>

          {/* Hero Action CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="pt-2 flex flex-wrap items-center justify-center gap-3"
          >
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-bold text-primary-foreground transition-all hover:opacity-90 shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95"
            >
              <Star className="h-4 w-4 fill-current" />
              <span>{fbConfig.heroCtaText || "Leave Your Feedback"}</span>
            </button>
            <button
              onClick={() => {
                document.getElementById("community-wall")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/60 backdrop-blur-sm px-5 py-2.5 text-xs sm:text-sm font-semibold text-foreground hover:bg-card hover:border-primary/40 transition-all active:scale-95"
            >
              <MessageSquareHeart className="h-4 w-4 text-primary" />
              <span>Explore Student Reviews</span>
            </button>
            <button
              onClick={scrollToSupport}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/60 backdrop-blur-sm px-5 py-2.5 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-card hover:border-primary/40 transition-all active:scale-95"
            >
              <HelpCircle className="h-4 w-4 text-primary" />
              <span>Help Desk</span>
            </button>
          </motion.div>

          {/* Social Proof Live Metrics */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 max-w-2xl mx-auto text-left"
          >
            <div className="rounded-2xl border border-border/60 bg-card/50 p-3 sm:p-4 backdrop-blur-sm shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Average Rating
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-xl sm:text-2xl font-bold text-foreground">{stats.avg}</span>
                <div className="flex items-center gap-0.5 text-amber-400">
                  <Star className="h-4 w-4 fill-amber-400" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/50 p-3 sm:p-4 backdrop-blur-sm shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Verified Reviews
              </p>
              <p className="mt-1 text-xl sm:text-2xl font-bold text-foreground">
                {stats.total > 0 ? stats.total : "Active"}
              </p>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/50 p-3 sm:p-4 backdrop-blur-sm shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Response Speed
              </p>
              <p className="mt-1 text-xl sm:text-2xl font-bold text-primary">
                {fbConfig.responseTimeText || "< 2 Hours"}
              </p>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/50 p-3 sm:p-4 backdrop-blur-sm shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Student Satisfaction
              </p>
              <p className="mt-1 text-xl sm:text-2xl font-bold text-emerald-500">
                {fbConfig.satisfactionRateText || `${stats.happyPercent}%`}
              </p>
            </div>
          </motion.div>
        </section>

        {/* ===================== APPROVED COMMUNITY REVIEWS WALL ===================== */}
        <section id="community-wall" className="mt-14 sm:mt-20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/60 pb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[11px] font-bold uppercase tracking-wider mb-1.5">
                <CheckCircle2 className="h-3 w-3" />
                <span>Verified Feedback Wall</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {fbConfig.reviewsWallTitle || "Community Reviews & Suggestions"}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                {fbConfig.reviewsWallSubtitle || "Real feedback from DIU students, CRs, and faculty members across all departments."}
              </p>
            </div>

            {/* Wall Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Filter reviews or dept..."
                value={wallSearchQuery}
                onChange={(e) => setWallSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-border bg-card focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: `All Reviews (${approvedFeedbacks.length})` },
              { id: "5-star", label: `★ 5 Stars (${stats.fiveStars})` },
              { id: "feature", label: "Feature Requests" },
              { id: "appreciation", label: "Appreciation" },
              { id: "suggestion", label: "Suggestions" },
              { id: "bug", label: "Bug Reports" },
              { id: "uiux", label: "UI / UX" },
              { id: "with-reply", label: "With Admin Response" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setWallCategoryFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  wallCategoryFilter === f.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-secondary/60 text-muted-foreground hover:text-foreground hover:bg-secondary border border-border/40"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Reviews Grid */}
          {filteredFeedbacks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border/80 bg-card/40 p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <MessageSquareHeart className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-foreground text-base">
                {wallSearchQuery || wallCategoryFilter !== "all"
                  ? "No reviews match your filter"
                  : "No community reviews published yet"}
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {wallSearchQuery || wallCategoryFilter !== "all"
                  ? "Try resetting the search query or selecting 'All Reviews'."
                  : "Be the first student to review DIU Sync! Share your thoughts in just a moment."}
              </p>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-xs font-bold text-primary-foreground hover:opacity-90"
              >
                <span>Write the First Review</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFeedbacks.map((item) => {
                const catInfo = CATEGORIES.find((c) => c.id === item.category) || CATEGORIES[0];

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 hover:shadow-lg ${
                      item.isFeatured
                        ? "border-primary/50 bg-gradient-to-b from-primary/[0.04] to-card ring-1 ring-primary/20 shadow-primary/5"
                        : "border-border/60 bg-card/70 hover:border-border"
                    }`}
                  >
                    <div>
                      {/* Top Meta: Stars & Category */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-3.5 w-3.5 ${
                                star <= (item.rating || 5)
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-muted-foreground/30"
                              }`}
                            />
                          ))}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {item.isFeatured && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/20 text-primary border border-primary/30">
                              <Pin className="h-2.5 w-2.5 fill-current" />
                              Featured
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${catInfo.color}`}
                          >
                            {catInfo.label}
                          </span>
                        </div>
                      </div>

                      {/* Title & Message */}
                      <h4 className="font-bold text-sm text-foreground leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs text-muted-foreground/90 mt-2 leading-relaxed whitespace-pre-wrap">
                        {item.message}
                      </p>

                      {/* Admin Reply Box if present */}
                      {item.adminReply && (
                        <div className="mt-3.5 p-3 rounded-xl bg-primary/[0.06] border border-primary/20 space-y-1 text-left">
                          <div className="flex items-center justify-between text-[11px] font-bold text-primary">
                            <span className="flex items-center gap-1">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Official Maintainer Note
                            </span>
                          </div>
                          <p className="text-xs text-foreground/90 leading-relaxed italic">
                            &ldquo;{item.adminReply}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Author Footer */}
                    <div className="mt-5 pt-3 border-t border-border/40 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {item.name ? item.name.charAt(0) : "U"}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-foreground truncate">{item.name}</p>
                          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                            {item.role && (
                              <span className="capitalize font-medium">{item.role}</span>
                            )}
                            {item.department && (
                              <>
                                <span>•</span>
                                <span className="font-bold text-primary">{item.department}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {new Date(item.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* ===================== SUPPORT HUB CHANNELS (Placed after Reviews Wall) ===================== */}
        <section ref={supportSectionRef} className="mt-16 sm:mt-24 space-y-4">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {fbConfig.helpDeskTitle || "Direct Student Help Desk"}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {fbConfig.helpDeskSubtitle || "Need immediate assistance with a routine issue or have technical questions?"}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
            {/* Telegram Community */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-sm shadow-xs hover:border-primary/40 hover:bg-card transition-all flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground text-sm">Community Discussion</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {fbConfig.telegramText || "Join our DIU student discussion group for routine announcements and peer support."}
                </p>
              </div>
              <div className="pt-4">
                <Link
                  href={fbConfig.telegramLink || (config.contact?.telegram ? `https://t.me/${config.contact.telegram.replace(/^@/, "")}` : "https://t.me/diusync")}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <span>Open Telegram</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* WhatsApp Urgent Helpline */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-sm shadow-xs hover:border-emerald-500/40 hover:bg-card transition-all flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
                  <Phone className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground text-sm">WhatsApp Helpline</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {fbConfig.whatsappText || "Fast support for missing room numbers, teacher initial conflicts, and CR verification."}
                </p>
              </div>
              <div className="pt-4">
                <Link
                  href={
                    fbConfig.whatsappNumber
                      ? (fbConfig.whatsappNumber.startsWith("http")
                          ? fbConfig.whatsappNumber
                          : `https://wa.me/${fbConfig.whatsappNumber.replace(/[^0-9]/g, "")}`)
                      : (config.contact?.whatsapp
                          ? `https://wa.me/${config.contact.whatsapp.replace(/[^0-9]/g, "")}`
                          : "https://wa.me/8801700000000")
                  }
                  target="_blank"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500 hover:underline"
                >
                  <span>Chat on WhatsApp</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Official Support Email */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-sm shadow-xs hover:border-indigo-500/40 hover:bg-card transition-all flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
                  <Mail className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground text-sm">Maintainer Desk Email</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  For administrative notices, department routine addition, or sponsorship inquiries.
                </p>
              </div>
              <div className="pt-4">
                <button
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-500 hover:underline"
                >
                  {copiedEmail ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedEmail ? "Email Copied!" : "Copy Support Email"}</span>
                </button>
              </div>
            </div>

            {/* Dedicated Bug Report Page */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-sm shadow-xs hover:border-rose-500/40 hover:bg-card transition-all flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold">
                  <Bug className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground text-sm">Report Parsing Bug</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {fbConfig.bugReportText || "Encountered an algorithmic routine parsing glitch? Submit detailed logs directly."}
                </p>
              </div>
              <div className="pt-4">
                <Link
                  href={fbConfig.bugReportLink || "/bug"}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-500 hover:underline"
                >
                  <span>Go to /bug Reporter</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ===================== PROMINENT FEEDBACK CTA BANNER ===================== */}
        <section className="mt-14 sm:mt-18">
          <div className="rounded-3xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden backdrop-blur-md shadow-lg shadow-primary/5">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/20 text-primary text-[11px] font-bold uppercase tracking-wider mb-1">
                <Sparkles className="h-3 w-3" />
                <span>{fbConfig.bannerBadge || "Your Voice Matters"}</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                {fbConfig.bannerHeading || "Have a thought or suggestion for DIU Sync?"}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-lg">
                {fbConfig.bannerSubtitle || "Click below to share your review. It takes less than 60 seconds and helps thousands of DIU students!"}
              </p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs sm:text-sm font-bold text-primary-foreground hover:opacity-90 transition-all shadow-md shadow-primary/25 hover:scale-105 active:scale-95 shrink-0"
            >
              <Star className="h-4 w-4 fill-current" />
              <span>{fbConfig.bannerButtonText || "Leave Your Feedback"}</span>
            </button>
          </div>
        </section>

        {/* ===================== FAQ ACCORDION ===================== */}
        <section className="mt-16 sm:mt-24 max-w-3xl mx-auto space-y-4">
          <div className="text-center space-y-1 mb-6">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Everything you need to know about routines, suggestions, and CR privileges.
            </p>
          </div>

          <div className="space-y-2.5">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-4 sm:p-5 flex items-center justify-between text-left gap-3 focus:outline-none"
                  >
                    <span className="font-bold text-xs sm:text-sm text-foreground">{faq.q}</span>
                    <span className="text-muted-foreground shrink-0">
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </span>
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs sm:text-[13px] text-muted-foreground/90 leading-relaxed border-t border-border/40 pt-3"
                      >
                        {faq.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Responsive Feedback Modal: Centered Dialog on Desktop, Drawer on Mobile */}
      <FeedbackModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        departments={departments}
      />

      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
