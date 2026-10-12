"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Phone,
  MessageSquare,
  Send,
  HelpCircle,
  Bug,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Users,
  UploadCloud,
  ImageIcon,
  X,
  Loader2,
  Share2,
  Building,
  Check,
  Copy,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { dbWrite, useSiteConfig } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

// Helper to format WhatsApp link
function getWhatsAppUrl(value: string): string {
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  const cleaned = value.replace(/[^0-9]/g, "");
  return `https://wa.me/${cleaned}`;
}

// Helper to format Telegram link
function getTelegramUrl(value: string): string {
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  const username = value.replace(/^@/, "");
  return `https://t.me/${username}`;
}

export default function ContactPage() {
  useTrackVisit();
  const { config, loading } = useSiteConfig();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    category: "general",
    subject: "",
    message: "",
  });

  const [imageUrl, setImageUrl] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedDetails, setSubmittedDetails] = useState<{
    name: string;
    email: string;
    subject: string;
    category: string;
  } | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isLoading = useMinLoadingTime(loading);

  if (isLoading) {
    return <PageLoader />;
  }

  const contactData = config.contact || {};
  const recipientEmail = contactData.receiveEmail || contactData.email || "";

  // Handle image upload to ImgBB
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload a valid image file (PNG, JPG, WebP).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image file size should be under 10MB.");
      return;
    }

    setUploadingImage(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch(
        "https://api.imgbb.com/1/upload?key=d16f9e2279ed67d44e6531987b56a995",
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await res.json();
      if (data.success && data.data?.url) {
        setImageUrl(data.data.url);
        toast.success("Screenshot uploaded successfully!");
      } else {
        toast.error("Failed to upload image: " + (data.error?.message || "Please try again."));
      }
    } catch {
      toast.error("Network error while uploading image. Please try again.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) {
      toast.error("Please fill in your name and message.");
      return;
    }

    setSubmitting(true);

    try {
      // 1. Save directly into Firebase Realtime Database
      await dbWrite.saveContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        category: form.category,
        subject: form.subject.trim() || "General Inquiry",
        message: form.message.trim(),
        imageUrl: imageUrl.trim() || undefined,
      });

      setSubmittedDetails({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim() || "General Inquiry",
        category: form.category,
      });

      setSubmitted(true);
      toast.success("Your message has been sent and recorded!");
    } catch (err: any) {
      console.error(err);
      toast.error("Could not send message. Please check your connection.");
    } finally {
      setSubmitting(false);
    }
  };

  const hasAnySocial =
    contactData.whatsapp ||
    contactData.telegram ||
    contactData.facebook ||
    contactData.instagram ||
    contactData.linkedin ||
    contactData.github;

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/40 via-background to-background pt-20 pb-16 sm:pt-28 sm:pb-20">
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[650px] h-[340px] bg-primary/10 blur-[130px] rounded-full" />
          <svg
            className="absolute inset-0 h-full w-full stroke-neutral-900/[0.06] dark:stroke-white/[0.08] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_20%,transparent_90%)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="contact-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#contact-grid)" />
          </svg>
        </div>

        <div className="mx-auto max-w-4xl px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-5 border border-primary/20 shadow-xs"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>We&apos;re Here to Help</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground"
          >
            Get in Touch with{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500">
              Team DIUSync
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed px-2"
          >
            {contactData.title ||
              "Have a question, feedback, feature proposal, or spotted an issue with a class routine? Let us know and we'll get back to you promptly."}
          </motion.p>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-start">
          {/* Left Column: Direct Channels & Social Media (5 cols, order-2 on mobile, order-1 on desktop) */}
          <div className="order-2 lg:order-1 lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                Connect With Us
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Reach out directly across any of our official channels or social platforms.
              </p>
            </div>

            {/* Direct Contact Cards */}
            <div className="space-y-3.5">
              {/* WhatsApp (Primary Fast Support) */}
              {contactData.whatsapp && (
                <div className="group rounded-2xl border border-emerald-500/20 hover:border-emerald-500/40 bg-card/70 backdrop-blur p-4.5 shadow-xs transition-all hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="h-11 w-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 border border-emerald-500/20">
                        <MessageSquare className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-foreground">WhatsApp</h3>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            Fast Response
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Chat directly with our maintainers
                        </p>
                        <a
                          href={getWhatsAppUrl(contactData.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                        >
                          <span>{contactData.whatsapp}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Telegram */}
              {contactData.telegram && (
                <div className="group rounded-2xl border border-sky-500/20 hover:border-sky-500/40 bg-card/70 backdrop-blur p-4.5 shadow-xs transition-all hover:shadow-md">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="h-11 w-11 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0 border border-sky-500/20">
                      <Send className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-foreground">Telegram</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Direct messaging and updates channel
                      </p>
                      <a
                        href={getTelegramUrl(contactData.telegram)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                      >
                        <span>{contactData.telegram}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* Direct Email */}
              {contactData.email && (
                <div className="group rounded-2xl border border-border/70 hover:border-primary/40 bg-card/70 backdrop-blur p-4.5 shadow-xs transition-all hover:shadow-md">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-foreground">Email Address</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Inquiries, sponsorships & academic suggestions
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <a
                          href={`mailto:${contactData.email}`}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary hover:underline break-all"
                        >
                          <span>{contactData.email}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopy(contactData.email!, "email")}
                          className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
                          title="Copy email"
                        >
                          {copiedKey === "email" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Phone / Hotline */}
              {contactData.phone && (
                <div className="group rounded-2xl border border-border/70 hover:border-primary/40 bg-card/70 backdrop-blur p-4.5 shadow-xs transition-all hover:shadow-md">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="h-11 w-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 border border-amber-500/20">
                      <Phone className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-foreground">Helpline / Phone</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Direct assistance for campus students
                      </p>
                      <a
                        href={`tel:${contactData.phone}`}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-foreground hover:text-primary transition-colors"
                      >
                        <span>{contactData.phone}</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* Campus Address */}
              {contactData.address && (
                <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur p-4.5 shadow-xs">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="h-11 w-11 rounded-xl bg-secondary text-foreground flex items-center justify-center shrink-0 border border-border">
                      <Building className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-foreground">Campus Location</h3>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        {contactData.address}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Social Media Links Grid */}
            {hasAnySocial && (
              <div className="rounded-2xl border border-border/70 bg-card/60 p-5 space-y-3.5">
                <div className="flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-primary" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Social Communities
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {contactData.facebook && (
                    <a
                      href={contactData.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-all shadow-2xs hover:scale-105"
                    >
                      <span className="h-2 w-2 rounded-full bg-blue-600" />
                      <span>Facebook</span>
                      <ExternalLink className="h-3 w-3 text-muted-foreground" />
                    </a>
                  )}

                  {contactData.telegram && (
                    <a
                      href={getTelegramUrl(contactData.telegram)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-all shadow-2xs hover:scale-105"
                    >
                      <span className="h-2 w-2 rounded-full bg-sky-500" />
                      <span>Telegram</span>
                      <ExternalLink className="h-3 w-3 text-muted-foreground" />
                    </a>
                  )}

                  {contactData.instagram && (
                    <a
                      href={contactData.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-all shadow-2xs hover:scale-105"
                    >
                      <span className="h-2 w-2 rounded-full bg-pink-500" />
                      <span>Instagram</span>
                      <ExternalLink className="h-3 w-3 text-muted-foreground" />
                    </a>
                  )}

                  {contactData.linkedin && (
                    <a
                      href={contactData.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-all shadow-2xs hover:scale-105"
                    >
                      <span className="h-2 w-2 rounded-full bg-blue-700" />
                      <span>LinkedIn</span>
                      <ExternalLink className="h-3 w-3 text-muted-foreground" />
                    </a>
                  )}

                  {contactData.github && (
                    <a
                      href={contactData.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-all shadow-2xs hover:scale-105"
                    >
                      <span className="h-2 w-2 rounded-full bg-neutral-800 dark:bg-white" />
                      <span>GitHub</span>
                      <ExternalLink className="h-3 w-3 text-muted-foreground" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Report a Bug Card */}
            <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-5">
              <div className="flex items-center gap-3 mb-2">
                <Bug className="h-5 w-5 text-purple-400" />
                <h4 className="text-sm font-bold text-foreground">Report a Problem / Bug</h4>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Found a glitch, routine conflict, or layout issue? Select the affected page and attach a screenshot.
              </p>
              <Link
                href="/bug"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-purple-400 hover:underline"
              >
                <span>Open Bug Reporter &rarr;</span>
              </Link>
            </div>

            {/* Meet Contributors Card */}
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
              <div className="flex items-center gap-3 mb-2">
                <Users className="h-5 w-5 text-primary" />
                <h4 className="text-sm font-bold text-foreground">Meet the Contributors</h4>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                DIUSync is created and maintained with dedication by community developers and campus leaders.
              </p>
              <Link
                href="/contributor"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
              >
                <span>View Contributors Directory &rarr;</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Contact Form with Screenshot Upload (7 cols, order-1 on mobile, order-2 on desktop) */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <div className="rounded-3xl border border-border/80 bg-card/70 backdrop-blur-xl p-6 sm:p-10 shadow-sm">
              <div className="mb-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    Send a Message
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                    <Sparkles className="h-3 w-3" />
                    <span>Live Admin Sync</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Fill out the form below. You can also upload a screenshot of your routine or issue.
                </p>
              </div>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-10 px-4 space-y-4"
                >
                  <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>
                  <h3 className="text-2xl font-bold text-foreground">Message Received!</h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                    Thank you,{" "}
                    <strong className="text-foreground">{submittedDetails?.name}</strong>. Your inquiry has been recorded into our administrative inbox and team alerts.
                  </p>

                  {recipientEmail && (
                    <div className="p-3.5 rounded-xl bg-secondary/50 border border-border text-xs text-muted-foreground max-w-md mx-auto">
                      A copy was also directed to{" "}
                      <span className="font-semibold text-foreground">{recipientEmail}</span>.
                    </div>
                  )}

                  <div className="pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setSubmittedDetails(null);
                        setForm({
                          name: "",
                          email: "",
                          phone: "",
                          category: "general",
                          subject: "",
                          message: "",
                        });
                        setImageUrl("");
                      }}
                      className="px-6 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-xs"
                    >
                      Send Another Message
                    </button>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4.5">
                  {/* Name and Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Your Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="e.g. John Doe"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm outline-hidden transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Email Address (Optional)
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="student@diu.edu.bd"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm outline-hidden transition-all"
                      />
                    </div>
                  </div>

                  {/* Phone and Category */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Phone / WhatsApp (Optional)
                      </label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+880 1XXXXXXXXX"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm outline-hidden transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Inquiry Category
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm outline-hidden transition-all cursor-pointer"
                      >
                        <option value="general">General Inquiry</option>
                        <option value="feedback">Feedback & Suggestion</option>
                        <option value="routine">Routine Issue / Conflict</option>
                        <option value="bug">Bug Report / Technical</option>
                        <option value="partnership">Collaboration / Club</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  {/* Subject */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      Subject
                    </label>
                    <input
                      type="text"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="e.g. Conflict in Section 60_A Friday Class"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm outline-hidden transition-all"
                    />
                  </div>

                  {/* Message */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      Your Message *
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Describe your inquiry, issue details, or thoughts..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background/60 focus:bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 text-xs sm:text-sm outline-hidden transition-all resize-y"
                    />
                  </div>

                  {/* Image / Screenshot Upload with ImgBB */}
                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Attach Screenshot or Image (Optional)
                    </label>

                    {imageUrl ? (
                      <div className="relative rounded-2xl border border-border bg-card p-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imageUrl}
                            alt="Uploaded attachment preview"
                            className="h-14 w-14 object-cover rounded-xl border border-border shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-foreground truncate">
                              Image attached
                            </p>
                            <a
                              href={imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-primary hover:underline inline-flex items-center gap-1"
                            >
                              <span>View uploaded image</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setImageUrl("")}
                          className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Remove image"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="group relative cursor-pointer border-2 border-dashed border-border/80 hover:border-primary/50 rounded-2xl p-5 text-center transition-all bg-card/40 hover:bg-card/70"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                        <div className="flex flex-col items-center justify-center space-y-1.5">
                          {uploadingImage ? (
                            <div className="flex items-center gap-2 text-xs font-medium text-primary py-2">
                              <Loader2 className="h-5 w-5 animate-spin" />
                              <span>Uploading screenshot to cloud...</span>
                            </div>
                          ) : (
                            <>
                              <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                                <UploadCloud className="h-5 w-5" />
                              </div>
                              <p className="text-xs font-bold text-foreground">
                                Click or drag to attach a screenshot
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                PNG, JPG, or WebP up to 10MB
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting || uploadingImage}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm hover:bg-primary/90 transition-all shadow-sm disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Send Message</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
