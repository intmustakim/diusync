"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Star,
  CheckCircle2,
  HelpCircle,
  Bug,
  Search,
  Pin,
  MessageSquare,
  Mail,
  Phone,
  Copy,
  Check,
  ArrowRight,
  ExternalLink,
  Heart,
  Plus,
  Clock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { useTrackVisit } from "@/lib/analytics";
import { useDepartments, useFeedbacks, useSiteConfig } from "@/lib/db";
import { DEFAULT_FEEDBACK_CONFIG } from "@/lib/defaults";
import type { FeedbackCategory } from "@/lib/types";
import { FeedbackModal } from "@/components/feedback/FeedbackModal";
import "./feedback.css";

const CATEGORIES: { id: FeedbackCategory; label: string }[] = [
  { id: "feature", label: "Feature request" },
  { id: "bug", label: "Bug report" },
  { id: "appreciation", label: "Appreciation" },
  { id: "suggestion", label: "Suggestion" },
  { id: "uiux", label: "UI / UX design" },
  { id: "other", label: "General feedback" },
];

const FAQ_ITEMS = [
  {
    q: "How does my feedback get published on this wall?",
    a: "After you submit, our maintainers review your feedback for spam and abusive content. Approved reviews are published on this wall, and admin replies appear alongside them.",
  },
  {
    q: "How frequently is the routine data synchronized with university sheets?",
    a: "Whenever department teams release updated schedule sheets, our parsing engine processes them and updates reflect on DIU Sync within minutes of publication.",
  },
  {
    q: "Can I report a wrong room number or teacher conflict directly?",
    a: "Yes. Use the WhatsApp helpline or the parsing bug reporter and include your batch, section, and the course in question so we can verify it quickly.",
  },
  {
    q: "How can Class Representatives (CRs) update their section schedule?",
    a: "CRs can contact the maintainers with their verification details. After verification, schedule corrections for their section are applied by the admin team.",
  },
  {
    q: "Is DIU Sync an official university application?",
    a: "No. DIU Sync is an unofficial, student-built platform that parses publicly released university routine documents.",
  },
];

export default function FeedbackPage() {
  useTrackVisit();
  const { config } = useSiteConfig();
  const { departments } = useDepartments();
  const { feedbacks: approvedFeedbacks } = useFeedbacks(true);

  const fbConfig = useMemo(
    () => ({
      ...DEFAULT_FEEDBACK_CONFIG,
      ...(config?.feedback || {}),
    }),
    [config?.feedback]
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [wallCategoryFilter, setWallCategoryFilter] = useState<string>("all");
  const [wallSearchQuery, setWallSearchQuery] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const stats = useMemo(() => {
    const total = approvedFeedbacks.length;
    if (total === 0) {
      return { total: 0, avg: "5.0", fiveStars: 0, happyPercent: 99 };
    }
    const sum = approvedFeedbacks.reduce((acc, f) => acc + (f.rating || 5), 0);
    const avg = (sum / total).toFixed(1);
    const fiveStars = approvedFeedbacks.filter((f) => f.rating === 5).length;
    const happy = approvedFeedbacks.filter((f) => (f.rating || 5) >= 4).length;
    const happyPercent = Math.round((happy / total) * 100);
    return { total, avg, fiveStars, happyPercent };
  }, [approvedFeedbacks]);

  const filteredFeedbacks = useMemo(() => {
    return approvedFeedbacks.filter((item) => {
      if (wallCategoryFilter === "5-star") {
        if (item.rating !== 5) return false;
      } else if (wallCategoryFilter === "with-reply") {
        if (!item.adminReply) return false;
      } else if (
        wallCategoryFilter !== "all" &&
        item.category !== wallCategoryFilter
      ) {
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

  const handleCopyEmail = () => {
    const email =
      config.contact?.email || config.contact?.receiveEmail || "diusync@gmail.com";
    try {
      navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      toast.success("Support email copied to clipboard!");
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      toast.error("Could not copy email");
    }
  };

  const telegramLink =
    fbConfig.telegramLink ||
    (config.contact?.telegram
      ? `https://t.me/${config.contact.telegram.replace(/^@/, "")}`
      : "https://t.me/diusync");
  const whatsappNumber =
    fbConfig.whatsappNumber || config.contact?.whatsapp || "8801700000000";
  const whatsappLink = whatsappNumber.startsWith("http")
    ? whatsappNumber
    : `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}`;

  const filterPills = [
    { id: "all", label: `All reviews (${approvedFeedbacks.length})` },
    { id: "5-star", label: `★ 5 stars (${stats.fiveStars})` },
    { id: "feature", label: "Feature requests" },
    { id: "appreciation", label: "Appreciation" },
    { id: "suggestion", label: "Suggestions" },
    { id: "bug", label: "Bug reports" },
    { id: "uiux", label: "UI / UX" },
    { id: "with-reply", label: "With admin response" },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="feedback-page flex-1 w-full pb-16">
        <div className="w">
          {/* HERO */}
          <div className="ab-h">
            <span className="ab-ey">
              <i />
              Community voice &amp; support desk
            </span>
            <h1>
              Support &amp; <mark>feedback.</mark>
            </h1>
            <p className="ab-ld">
              Built with students, for students. Have a brilliant suggestion, routine correction, or feature request? Leave your review below or get in touch with our student support maintainers.
            </p>
            <div className="ab-cta">
              <button
                type="button"
                className="ab-b p"
                onClick={() => setIsModalOpen(true)}
              >
                <Star className="i" strokeWidth={1.7} />
                Leave your feedback
              </button>
              <a className="ab-b" href="#reviews">
                <MessageSquare className="i" strokeWidth={1.7} />
                Explore student reviews
              </a>
              <a className="ab-b" href="#help">
                <HelpCircle className="i" strokeWidth={1.7} />
                Help desk
              </a>
            </div>
          </div>

          {/* STATS 4 BENTO GRID (.ab-st4 — isolated from global .st4) */}
          <div className="ab-st4">
            <div
              className="ab-st4-card"
              style={{ "--k": "#d97706" } as React.CSSProperties}
            >
              <div className="ab-st4-top">
                <span>Average rating</span>
                <span className="ab-st4-ic">
                  <Star className="i" strokeWidth={1.7} />
                </span>
              </div>
              <b>
                {stats.avg}
                <Star className="i" strokeWidth={1.7} fill="currentColor" />
              </b>
            </div>

            <div
              className="ab-st4-card"
              style={{ "--k": "#2563eb" } as React.CSSProperties}
            >
              <div className="ab-st4-top">
                <span>Verified reviews</span>
                <span className="ab-st4-ic">
                  <CheckCircle2 className="i" strokeWidth={1.7} />
                </span>
              </div>
              <b>{stats.total > 0 ? stats.total : "Active"}</b>
            </div>

            <div
              className="ab-st4-card"
              style={{ "--k": "#7c3aed" } as React.CSSProperties}
            >
              <div className="ab-st4-top">
                <span>Response speed</span>
                <span className="ab-st4-ic">
                  <Clock className="i" strokeWidth={1.7} />
                </span>
              </div>
              <b>&lt; 1 hour</b>
            </div>

            <div
              className="ab-st4-card"
              style={{ "--k": "#16a34a" } as React.CSSProperties}
            >
              <div className="ab-st4-top">
                <span>Student satisfaction</span>
                <span className="ab-st4-ic">
                  <Sparkles className="i" strokeWidth={1.7} />
                </span>
              </div>
              <b>{stats.happyPercent}%</b>
            </div>
          </div>

          {/* COMMUNITY REVIEWS WALL */}
          <div className="ab-sec ab-sh" id="reviews">
            <div className="ab-sh-row">
              <div>
                <span className="ab-ey">
                  <CheckCircle2 className="i" strokeWidth={1.7} />
                  Verified feedback wall
                </span>
                <h2>Community reviews &amp; suggestions</h2>
                <p style={{ marginTop: 14, color: "var(--mut)", fontSize: 17, maxWidth: "52ch" }}>
                  Real feedback from DIU students, CRs, and faculty members across all departments.
                </p>
              </div>
              <label className="ab-sr">
                <Search className="i" strokeWidth={1.7} />
                <input
                  id="q"
                  placeholder="Filter reviews or dept…"
                  aria-label="Filter reviews"
                  value={wallSearchQuery}
                  onChange={(e) => setWallSearchQuery(e.target.value)}
                />
              </label>
            </div>

            <div className="ab-pills" id="ch" role="group" aria-label="Review filters">
              {filterPills.map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  className="ab-pill"
                  aria-pressed={wallCategoryFilter === pill.id}
                  onClick={() => setWallCategoryFilter(pill.id)}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {filteredFeedbacks.length === 0 ? (
              <div className="ab-ne" id="em">
                <span className="ic">
                  <MessageSquare className="i" strokeWidth={1.7} />
                </span>
                <h3 id="emt">
                  {wallSearchQuery || wallCategoryFilter !== "all"
                    ? "No reviews match your filter"
                    : "No community reviews published yet"}
                </h3>
                <p id="emp">
                  {wallSearchQuery || wallCategoryFilter !== "all"
                    ? "Try a different keyword or category."
                    : "Be the first student to review DIU Sync! Share your thoughts in just a moment."}
                </p>
                <button
                  type="button"
                  className="ab-b p"
                  onClick={() => setIsModalOpen(true)}
                >
                  Write the first review
                  <ArrowRight className="i" strokeWidth={1.7} />
                </button>
              </div>
            ) : (
              <div className="ab-rw-grid">
                {filteredFeedbacks.map((item) => {
                  const catInfo =
                    CATEGORIES.find((c) => c.id === item.category) || CATEGORIES[0];
                  return (
                    <article key={item.id} className="ab-f">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <div className="flex items-center gap-1 text-[var(--fg)]">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3.5 w-3.5 ${
                                  star <= (item.rating || 5)
                                    ? "fill-current"
                                    : "text-[var(--mut)] opacity-30"
                                }`}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {item.isFeatured && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--sub)] text-[var(--fg)] border border-[var(--bd)]">
                                <Pin className="h-2.5 w-2.5 fill-current" />
                                Featured
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--sub)] text-[var(--mut)]">
                              {catInfo.label}
                            </span>
                          </div>
                        </div>

                        <h3>{item.title}</h3>
                        <p>{item.message}</p>

                        {item.adminReply && (
                          <div className="ab-gl">
                            <b className="badge">Note</b>
                            <span>
                              <strong style={{ color: "var(--fg)", display: "block" }}>
                                Official Maintainer Reply
                              </strong>
                              &ldquo;{item.adminReply}&rdquo;
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 pt-4 border-t border-[var(--bd)] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-[10px] bg-[var(--sub)] text-[var(--fg)] border border-[var(--bd)] flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {item.name ? item.name.charAt(0) : "U"}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-xs text-[var(--fg)] truncate m-0">
                              {item.name}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-[var(--mut)]">
                              {item.role && <span className="capitalize">{item.role}</span>}
                              {item.department && (
                                <>
                                  <span>•</span>
                                  <span className="font-semibold text-[var(--fg)]">
                                    {item.department}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] text-[var(--mut)] shrink-0">
                          {new Date(item.createdAt).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* DIRECT STUDENT HELP DESK */}
          <div className="ab-sec ab-sh" id="help">
            <span className="ab-ey">
              <HelpCircle className="i" strokeWidth={1.7} />
              Support channels
            </span>
            <h2>Direct student help desk</h2>
            <p>
              Need immediate assistance with a routine issue or have technical questions?
            </p>

            <div className="ab-h4-grid">
              <a
                className="ab-f"
                style={{ "--k": "#2563eb" } as React.CSSProperties}
                href={telegramLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div>
                  <span className="ic">
                    <MessageSquare className="i" strokeWidth={1.7} />
                  </span>
                  <h3>Community discussion</h3>
                  <p>
                    Join our DIU student discussion group for routine announcements and peer support.
                  </p>
                </div>
                <span className="ab-op">
                  Open Telegram
                  <ExternalLink className="i" strokeWidth={1.7} />
                </span>
              </a>

              <a
                className="ab-f"
                style={{ "--k": "#16a34a" } as React.CSSProperties}
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div>
                  <span className="ic">
                    <Phone className="i" strokeWidth={1.7} />
                  </span>
                  <h3>WhatsApp helpline</h3>
                  <p>
                    Fast support for missing room numbers, teacher initial conflicts, and CR verification.
                  </p>
                </div>
                <span className="ab-op">
                  Chat on WhatsApp
                  <ExternalLink className="i" strokeWidth={1.7} />
                </span>
              </a>

              <button
                type="button"
                className="ab-f"
                style={{ "--k": "#7c3aed" } as React.CSSProperties}
                id="cp"
                onClick={handleCopyEmail}
              >
                <div>
                  <span className="ic">
                    <Mail className="i" strokeWidth={1.7} />
                  </span>
                  <h3>Maintainer desk email</h3>
                  <p>
                    For administrative notices, department routine addition, or sponsorship inquiries.
                  </p>
                </div>
                <span className="ab-op">
                  {copiedEmail ? (
                    <Check className="i text-emerald-500" strokeWidth={1.7} />
                  ) : (
                    <Copy className="i" strokeWidth={1.7} />
                  )}
                  <span id="cpt">{copiedEmail ? "Copied" : "Copy support email"}</span>
                </span>
              </button>

              <Link
                className="ab-f"
                style={{ "--k": "#e11d48" } as React.CSSProperties}
                href="/bug"
              >
                <div>
                  <span className="ic">
                    <Bug className="i" strokeWidth={1.7} />
                  </span>
                  <h3>Report parsing bug</h3>
                  <p>
                    Encountered an algorithmic routine parsing glitch? Submit detailed logs directly.
                  </p>
                </div>
                <span className="ab-op">
                  Go to /bug reporter
                  <ArrowRight className="i" strokeWidth={1.7} />
                </span>
              </Link>
            </div>
          </div>

          {/* FAQ ACCORDION SECTION */}
          <div className="ab-sec ab-faq-grid" id="faq">
            <div className="ab-sh ab-faq-sticky">
              <span className="ab-ey">
                <HelpCircle className="i" strokeWidth={1.7} />
                Common answers
              </span>
              <h2>Frequently asked questions</h2>
              <p>
                Everything you need to know about routines, suggestions, and CR privileges.
              </p>
            </div>

            <div className="ab-faq-list" id="qs">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <details key={idx} className="ab-faq-card" open={isOpen}>
                    <summary
                      onClick={(e) => {
                        e.preventDefault();
                        setOpenFaq(isOpen ? null : idx);
                      }}
                    >
                      <span>{faq.q}</span>
                      <span className="ab-faq-pl">
                        <Plus className="i" strokeWidth={1.7} />
                      </span>
                    </summary>
                    <div className="ab-faq-an">{faq.a}</div>
                  </details>
                );
              })}
            </div>
          </div>

          {/* INVERTED FEEDBACK CTA CARD (matches .ab-sp) */}
          <div className="ab-sp" id="cta">
            <div className="ab-sp-hd">
              <span className="ic">
                <Heart className="i" strokeWidth={1.7} />
              </span>
              <div>
                <h2>Have a thought or suggestion for DIU Sync?</h2>
                <small>Your voice matters — feedback shapes every new release.</small>
              </div>
            </div>
            <p>
              Click below to share your review. It takes less than 60 seconds and helps thousands of DIU students!
            </p>
            <div>
              <button
                type="button"
                className="ab-b"
                onClick={() => setIsModalOpen(true)}
              >
                <Star className="i" strokeWidth={1.7} />
                Leave your feedback
              </button>
            </div>
          </div>
        </div>
      </main>

      <FeedbackModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        departments={departments}
      />

      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
