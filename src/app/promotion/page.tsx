"use client";

import { useState, useRef, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Megaphone,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  UploadCloud,
  ImageIcon,
  X,
  Loader2,
  Send,
  ShieldCheck,
  TrendingUp,
  Users,
  Eye,
  Check,
  Phone,
  Mail,
  MessageCircle,
  HelpCircle,
  Calendar,
  Globe,
  Star,
  Zap,
  Target,
  Clock,
  ChevronDown,
  Layers,
  Laptop,
  GraduationCap,
  Building,
  Award,
  MousePointerClick,
  FileCheck,
  ShieldAlert,
  BadgeCheck,
  Rocket,
  HeartHandshake,
} from "lucide-react";
import { toast } from "sonner";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { dbWrite, useSiteConfig } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { DEFAULT_PROMOTION_PACKAGES, DEFAULT_PROMOTION_POLICIES } from "@/lib/defaults";

export default function PromotionPage() {
  useTrackVisit();
  const { config, loading: configLoading } = useSiteConfig();
  const isLoading = useMinLoadingTime(configLoading, 300);

  // Form expansion state — initially hidden as requested
  const [showForm, setShowForm] = useState(false);
  const formSectionRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form field states
  const [brandName, setBrandName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [notes, setNotes] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // FAQ open item tracker
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Resolved packages & policies from config
  const packages = useMemo(() => {
    if (config?.promotion?.packages && config.promotion.packages.length > 0) {
      return config.promotion.packages;
    }
    return DEFAULT_PROMOTION_PACKAGES;
  }, [config?.promotion?.packages]);

  const policies = useMemo(() => {
    if (config?.promotion?.policyNotes && config.promotion.policyNotes.length > 0) {
      return config.promotion.policyNotes;
    }
    return DEFAULT_PROMOTION_POLICIES;
  }, [config?.promotion?.policyNotes]);

  // Selected package details
  const currentPackage = useMemo(() => {
    return packages.find((p) => p.id === selectedPackageId) || null;
  }, [packages, selectedPackageId]);

  // Handler to reveal form and scroll smoothly
  const handleOpenForm = (pkgId?: string) => {
    setShowForm(true);
    if (pkgId) {
      setSelectedPackageId(pkgId);
    }
    // Allow React state to flush, then scroll
    setTimeout(() => {
      if (formSectionRef.current) {
        formSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 100);
  };

  const handleToggleForm = () => {
    if (!showForm) {
      handleOpenForm();
    } else {
      setShowForm(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image file size must be less than 10MB.");
      return;
    }

    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(
        "https://api.imgbb.com/1/upload?key=d16f9e2279ed67d44e6531987b56a995",
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await res.json();
      if (data.success && data.data?.url) {
        setBannerImageUrl(data.data.url);
        toast.success("Banner image uploaded successfully!");
      } else {
        toast.error("Failed to upload image: " + (data.error?.message || "Please try again."));
      }
    } catch {
      toast.error("Network error while uploading image.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!brandName.trim()) {
      toast.error("Please provide your Brand or Business Name.");
      return;
    }

    if (!contactName.trim()) {
      toast.error("Please provide your Contact Person Name.");
      return;
    }

    if (!phone.trim()) {
      toast.error("Please enter a WhatsApp or Phone number.");
      return;
    }

    if (!email.trim()) {
      toast.error("Please enter your contact Email.");
      return;
    }

    if (!selectedPackageId) {
      toast.error("Please select a promotion package.");
      return;
    }

    const pkg = packages.find((p) => p.id === selectedPackageId);

    setSubmitting(true);

    try {
      await dbWrite.savePromotionRequest({
        brandName: brandName.trim(),
        contactName: contactName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        websiteUrl: websiteUrl.trim() || undefined,
        packageId: selectedPackageId,
        packageName: pkg?.name || selectedPackageId,
        packagePrice: pkg?.price || "",
        packageDuration: pkg?.duration || "",
        notes: notes.trim() || undefined,
        bannerImageUrl: bannerImageUrl.trim() || undefined,
      });

      setSubmitted(true);
      toast.success("Promotion request submitted successfully! Our team will contact you soon.");
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to submit promotion request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return <PageLoader />;
  }

  const headlineTitle =
    config?.promotion?.headlineTitle ||
    "Promote Your Brand & Reach Thousands of DIU Students";
  const headlineSubtitle =
    config?.promotion?.headlineSubtitle ||
    "High-impact homepage banners and verified campus brand partnerships designed to connect your business directly with DIU students, teachers, and university visitors.";

  const whatsappContact = config?.promotion?.contactWhatsapp || config?.contact?.whatsapp;
  const phoneContact = config?.promotion?.contactPhone || config?.contact?.phone;
  const emailContact = config?.promotion?.contactEmail || config?.contact?.email;

  const helplineStatusText =
    config?.promotion?.helplineStatusText ||
    "Direct Maintainer Desk · Typical Response < 1 Hour";
  const helplineTitle =
    config?.promotion?.helplineTitle ||
    "Have Custom Sponsorship Questions or Need Design Help?";
  const helplineDescription =
    config?.promotion?.helplineDescription ||
    "Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly.";
  const whatsappButtonText =
    config?.promotion?.whatsappButtonText ||
    "WhatsApp Chat";

  const faqs = [
    {
      q: "Who is eligible to promote on DIUSync?",
      a: "Any business, student startup, campus club, coaching academy, hostel, cafe, or tech brand offering services, products, or discounts relevant to Daffodil International University students and staff can promote with us. Content must adhere to university guidelines.",
    },
    {
      q: "How fast will my banner go live after submitting the form?",
      a: "Our admin team reviews all incoming requests within 12–24 hours. We will contact you via WhatsApp or phone to finalize the dates and banner creative. Once mutually agreed and approved by admin, the banner goes live instantly on the homepage.",
    },
    {
      q: "Can I update my banner image or link during the campaign?",
      a: "Yes! If you have a weekend flash deal or want to update your referral link, you can easily message our admin team on WhatsApp, and we will update the live banner in real time without downtime.",
    },
    {
      q: "What payment methods are supported?",
      a: "We support standard Bangladeshi mobile financial services (bKash, Nagad, Rocket) as well as direct bank transfers. Payment is only finalized after both parties confirm the campaign schedule and banner design.",
    },
    {
      q: "Do you offer custom packages for semester-long or year-round partnerships?",
      a: "Yes. For clubs, flagship university sponsors, or long-term brand partnerships across mid-terms and finals, we offer custom multi-month packages with high rotation and featured social tags.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
      {/* ============================================================== */}
      {/* 1. HERO SECTION                                                */}
      {/* ============================================================== */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/40 via-background to-background pt-14 pb-12 sm:pt-20 sm:pb-16">
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[720px] h-[380px] bg-primary/10 blur-[150px] rounded-full" />
          <svg
            className="absolute inset-0 h-full w-full stroke-neutral-900/[0.06] dark:stroke-white/[0.08] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_20%,transparent_90%)]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="promo-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" strokeWidth="1" strokeDasharray="2 3" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#promo-grid)" />
          </svg>
        </div>

        <div className="mx-auto max-w-5xl px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-4 border border-primary/20 shadow-xs"
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>Promotion & Brand Sponsorship</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl xs:text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground max-w-4xl mx-auto leading-[1.15]"
          >
            {headlineTitle.includes("DIU Students") ? (
              <>
                Promote Your Brand & Reach{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500">
                  Thousands of DIU Students
                </span>
              </>
            ) : (
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500">
                {headlineTitle}
              </span>
            )}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed px-2"
          >
            {headlineSubtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
            className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4"
          >
            <button
              onClick={() => handleOpenForm()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all active:scale-[0.98] cursor-pointer"
            >
              <span>Want to Get Promoted?</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href="#packages"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card/60 backdrop-blur-md px-5 py-3.5 text-sm font-semibold text-foreground hover:bg-secondary/70 transition-all cursor-pointer"
            >
              <span>Explore Packages</span>
            </a>
          </motion.div>

          {/* Key Metrics / Proof Stats */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-10 sm:mt-14 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 max-w-4xl mx-auto text-left"
          >
            <div className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 text-primary mb-1">
                <Users className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Campus Reach</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">25,000+</p>
              <p className="text-xs text-muted-foreground mt-0.5">Active DIU students</p>
            </div>

            <div className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 text-blue-500 mb-1">
                <Eye className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Monthly Views</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">150,000+</p>
              <p className="text-xs text-muted-foreground mt-0.5">Routine searches</p>
            </div>

            <div className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 text-emerald-500 mb-1">
                <TrendingUp className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Prime Placement</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">Top Banner</p>
              <p className="text-xs text-muted-foreground mt-0.5">Homepage top visibility</p>
            </div>

            <div className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 text-amber-500 mb-1">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Fast Launch</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">&lt; 24 Hours</p>
              <p className="text-xs text-muted-foreground mt-0.5">Review & go-live</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 2. WHY PROMOTE ON DIUSYNC? (VALUE PROPOSITION)                 */}
      {/* ============================================================== */}
      <section className="py-14 sm:py-20 border-b border-border/60 bg-background">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-2 border border-primary/20">
              <Sparkles className="h-3 w-3" />
              <span>Unmatched Campus Impact</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground tracking-tight">
              Why Brands & Clubs Choose DIUSync
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-muted-foreground">
              DIUSync is the everyday routine companion for students across every department. Here is why partnering with us delivers unmatched results.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-sm p-6 space-y-3 hover:border-primary/40 transition-all">
              <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Daily Habit Usage</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Students check their class routine 3 to 5 times a day. Your campaign is seen repeatedly during class gaps, transit, and before exams.
              </p>
            </div>

            <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-sm p-6 space-y-3 hover:border-blue-500/40 transition-all">
              <div className="h-11 w-11 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                <Target className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Zero Wasted Budget</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                100% of our audience are active university students, faculty members, and campus residents. Every single impression is relevant.
              </p>
            </div>

            <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-sm p-6 space-y-3 hover:border-emerald-500/40 transition-all">
              <div className="h-11 w-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Exclusive Spotlight</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                We don't flood users with dozens of tiny ads. Only one premier verified banner is featured at a time to maximize attention and trust.
              </p>
            </div>

            <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-sm p-6 space-y-3 hover:border-amber-500/40 transition-all">
              <div className="h-11 w-11 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                <MousePointerClick className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Direct Click Action</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Seamless one-click redirection to your WhatsApp chat, Facebook page, store URL, or special student registration landing page.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 3. CAMPUS AUDIENCE BREAKDOWN                                   */}
      {/* ============================================================== */}
      <section className="py-14 sm:py-20 border-b border-border/60 bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-2 border border-primary/20">
              <Users className="h-3 w-3" />
              <span>Target Demographics</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground tracking-tight">
              Connect With the Right Students
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-muted-foreground">
              Whatever your business or club offers, DIUSync gives you direct access to highly interested student segments.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-7 space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                <Laptop className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Tech, CSE & Software</h3>
                <p className="text-xs text-muted-foreground mt-1">High disposable interest in tech gear & learning</p>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                  <span>Coding bootcamps & certification courses</span>
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                  <span>Laptops, keyboards, gadgets & accessories</span>
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                  <span>Internship hiring, hackathons & tech events</span>
                </li>
              </ul>
            </div>

            <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-7 space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">BBA, Law & Humanities</h3>
                <p className="text-xs text-muted-foreground mt-1">Active consumer & student community</p>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                  <span>IELTS, GRE & Spoken English academies</span>
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                  <span>Apparel, fashion, eyewear & youth brands</span>
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                  <span>Student leadership & university festival tickets</span>
                </li>
              </ul>
            </div>

            <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-7 space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <Building className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Hostels, Food & Local Services</h3>
                <p className="text-xs text-muted-foreground mt-1">Ashulia & Daffodil Smart City radius</p>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>Student hostels, bachelor flats & mess</span>
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>Cafes, restaurants, food delivery & snacks</span>
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>Transport, shuttle services & print stationery</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 4. PACKAGES SECTION                                            */}
      {/* ============================================================== */}
      <section id="packages" className="py-14 sm:py-20 border-b border-border/60 bg-background scroll-mt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-2 border border-primary/20">
              <Zap className="h-3 w-3" />
              <span>Transparent Pricing</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground tracking-tight">
              Select Your Promotion Package
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-muted-foreground">
              Choose the package that fits your campaign schedule. Every package includes direct referral buttons, responsive mobile rendering, and fast approval.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-stretch">
            {packages.map((pkg, idx) => {
              const isPopular = pkg.popular;
              return (
                <div
                  key={pkg.id || idx}
                  className={`relative flex flex-col rounded-3xl p-6 sm:p-8 transition-all duration-200 border ${
                    isPopular
                      ? "border-primary bg-card shadow-xl shadow-primary/10 ring-2 ring-primary/20"
                      : "border-border/80 bg-card/70 hover:border-border hover:shadow-md"
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
                        <Sparkles className="h-3 w-3" />
                        {pkg.badge || "Most Popular"}
                      </span>
                    </div>
                  )}

                  {!isPopular && pkg.badge && (
                    <div className="mb-3">
                      <span className="inline-block rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground border border-border">
                        {pkg.badge}
                      </span>
                    </div>
                  )}

                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-foreground">{pkg.name}</h3>
                    {pkg.tagline && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {pkg.tagline}
                      </p>
                    )}
                  </div>

                  <div className="mb-6 flex items-baseline gap-2 border-b border-border/60 pb-6">
                    <span className="text-3xl sm:text-4xl font-black text-foreground">{pkg.price}</span>
                    <span className="text-xs font-medium text-muted-foreground">/ {pkg.duration}</span>
                  </div>

                  <div className="flex-1 space-y-3 mb-8">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Included in this package:
                    </p>
                    {pkg.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-foreground/90">
                        <div className="h-4 w-4 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="h-3 w-3" />
                        </div>
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleOpenForm(pkg.id)}
                    className={`w-full py-3 px-4 rounded-2xl text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 ${
                      isPopular
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90"
                        : "border border-border bg-secondary hover:bg-secondary/80 text-foreground"
                    }`}
                  >
                    <span>Choose {pkg.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 5. HOW IT WORKS (STEP-BY-STEP WORKFLOW)                        */}
      {/* ============================================================== */}
      <section className="py-14 sm:py-20 border-b border-border/60 bg-muted/20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-2 border border-primary/20">
              <Layers className="h-3 w-3" />
              <span>Simple Workflow</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              How the Partnership Works
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              From your initial proposal to live homepage visibility in 4 transparent steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-3 relative">
              <div className="h-10 w-10 rounded-2xl bg-primary text-primary-foreground font-black flex items-center justify-center text-sm shadow-sm">
                01
              </div>
              <h3 className="text-base font-bold text-foreground">Select & Apply</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Choose your desired package, fill in your brand details and phone number in our quick 1-minute form below.
              </p>
            </div>

            <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-3 relative">
              <div className="h-10 w-10 rounded-2xl bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                02
              </div>
              <h3 className="text-base font-bold text-foreground">Direct Contact</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Our team reaches out to you within 12–24 hours via WhatsApp or Phone to verify banner design and dates.
              </p>
            </div>

            <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-3 relative">
              <div className="h-10 w-10 rounded-2xl bg-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                03
              </div>
              <h3 className="text-base font-bold text-foreground">Admin Approval</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Once confirmed, the admin approves your campaign and immediately launches your banner live on DIUSync.
              </p>
            </div>

            <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-3 relative">
              <div className="h-10 w-10 rounded-2xl bg-amber-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                04
              </div>
              <h3 className="text-base font-bold text-foreground">Student Leads</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Enjoy continuous student impressions and direct visitor traffic to your website, social page, or WhatsApp.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 6. BANNER CREATIVE SPECS & PRO TIPS                            */}
      {/* ============================================================== */}
      <section className="py-12 sm:py-16 border-b border-border/60 bg-background">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl border border-border/80 bg-gradient-to-r from-card via-card to-secondary/30 p-6 sm:p-10">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-7 space-y-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase border border-primary/20">
                  <ImageIcon className="h-3 w-3" />
                  <span>Banner Specifications</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-foreground">
                  Creative Guidelines for Maximum Clicks
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  To ensure your banner looks sharp on mobile screens and high-resolution Retina laptops, follow these specifications:
                </p>
                <div className="space-y-2 pt-2 text-xs sm:text-sm text-foreground/90">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span><strong>Dimensions:</strong> 1200 × 450 px (or 16:9 ratio landscape)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span><strong>Formats:</strong> High-res PNG, JPG, or WEBP (under 10MB)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span><strong>Pro Tip:</strong> Add a student discount or promo code (e.g., "DIU15") for 3x higher click-through</span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-5 bg-card/80 border border-border rounded-2xl p-5 text-center space-y-3">
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                  <FileCheck className="h-5 w-5" />
                </div>
                <h4 className="text-sm font-bold text-foreground">Need Banner Design Assistance?</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Don't have a banner ready yet? Don't worry! You can submit the request now with your brand name, and our team will help you format it during our WhatsApp consultation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 7. PROMOTION POLICY & COMMUNITY STANDARDS                     */}
      {/* ============================================================== */}
      <section className="relative py-16 sm:py-24 border-b border-border/60 bg-gradient-to-b from-secondary/30 via-background to-secondary/20 overflow-hidden">
        {/* Subtle ambient glowing background */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[650px] h-[320px] bg-primary/10 blur-[130px] rounded-full" />
          <div className="absolute -bottom-10 right-10 w-[350px] h-[250px] bg-blue-500/10 blur-[120px] rounded-full" />
        </div>

        <div className="mx-auto max-w-6xl px-4 sm:px-6 relative z-10">
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-3 border border-primary/20 shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Trust & Community Standards</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
              Promotion Policies &{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-blue-500 to-indigo-500">
                Integrity Standards
              </span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
              We maintain high trust across the DIU campus. Every promotion is reviewed by our admin team to ensure genuine student value, safety, and community transparency.
            </p>
          </div>

          {/* Cards Grid: Core Policy Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 mb-10">
            {/* Pillar 1: Genuine Value */}
            <div className="group relative rounded-3xl border border-border/80 bg-card/70 backdrop-blur-xl p-6 sm:p-7 transition-all duration-200 hover:border-amber-500/50 hover:shadow-lg hover:shadow-amber-500/5">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20 group-hover:scale-105 transition-transform">
                  <Sparkles className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                  Value First
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-foreground mb-2">
                Genuine Student Relevance
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                All campaigns must provide authentic value, real student discounts, or campus-relevant services that genuinely benefit DIU students and faculty.
              </p>
            </div>

            {/* Pillar 2: Safety & Ethical Standards */}
            <div className="group relative rounded-3xl border border-border/80 bg-card/70 backdrop-blur-xl p-6 sm:p-7 transition-all duration-200 hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/5">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20 group-hover:scale-105 transition-transform">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                  Zero Spam
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-foreground mb-2">
                Strict Safety & Ethics
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Misleading, illegal, political, gambling, or adult promotional content is strictly prohibited. We protect our student community with zero tolerance.
              </p>
            </div>

            {/* Pillar 3: Clear 'Partner' Badging */}
            <div className="group relative rounded-3xl border border-border/80 bg-card/70 backdrop-blur-xl p-6 sm:p-7 transition-all duration-200 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/5">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center border border-blue-500/20 group-hover:scale-105 transition-transform">
                  <BadgeCheck className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full border border-blue-500/20">
                  Transparent
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-foreground mb-2">
                Clear Community Labeling
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Every live homepage campaign clearly features a 'Sponsored' or 'Campus Partner' badge to preserve editorial integrity and student trust.
              </p>
            </div>

            {/* Pillar 4: Rapid 12-24h Verification */}
            <div className="group relative rounded-3xl border border-border/80 bg-card/70 backdrop-blur-xl p-6 sm:p-7 transition-all duration-200 hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-500/5">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center border border-indigo-500/20 group-hover:scale-105 transition-transform">
                  <Clock className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
                  Fast Turnaround
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-foreground mb-2">
                12–24h Direct Review
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Our admin team reviews every incoming proposal and contacts you via WhatsApp or Phone to verify creatives, target dates, and offer details.
              </p>
            </div>

            {/* Pillar 5: Instant Live Launch */}
            <div className="group relative rounded-3xl border border-border/80 bg-card/70 backdrop-blur-xl p-6 sm:p-7 transition-all duration-200 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 md:col-span-2 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 group-hover:scale-105 transition-transform">
                  <Rocket className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20">
                  Zero Downtime
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-foreground mb-2">
                One-Click Admin Approval & Live Sync
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Once terms and creatives are mutually agreed upon, our administrative panel approves and deploys your campaign directly to the homepage instantly in real time.
              </p>
            </div>
          </div>

          {/* Additional Dynamic Guidelines (if admin customized them in settings) */}
          {policies.length > 0 && (
            <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-md p-6 sm:p-8 mb-8">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-7 w-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <HeartHandshake className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-bold text-foreground uppercase tracking-wider">
                  Official Partnership Terms
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {policies.map((policy, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3.5 rounded-2xl bg-secondary/30 border border-border/50 text-xs sm:text-sm text-foreground/90">
                    <div className="h-5 w-5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="h-3 w-3" />
                    </div>
                    <span className="leading-relaxed">{policy}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Advertiser Helpline / Direct Desk (Balanced & Premium) */}
          <div className="rounded-3xl border border-border/90 bg-gradient-to-r from-card via-card to-primary/5 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>{helplineStatusText}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-foreground">
                  {helplineTitle}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {helplineDescription}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                {whatsappContact && (
                  <a
                    href={`https://wa.me/${whatsappContact.replace(/\D/g, "")}?text=${encodeURIComponent(
                      "Hi DIUSync Team, I want to inquire about advertising and promotion options on the platform."
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98] cursor-pointer flex-1 sm:flex-initial"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{whatsappButtonText}</span>
                  </a>
                )}
                {phoneContact && (
                  <a
                    href={`tel:${phoneContact}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-border bg-secondary hover:bg-secondary/80 text-foreground text-xs sm:text-sm font-semibold transition-all cursor-pointer flex-1 sm:flex-initial"
                  >
                    <Phone className="h-4 w-4" />
                    <span>{phoneContact}</span>
                  </a>
                )}
                {emailContact && (
                  <a
                    href={`mailto:${emailContact}?subject=${encodeURIComponent("DIUSync Promotion Inquiry")}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-border bg-secondary hover:bg-secondary/80 text-foreground text-xs sm:text-sm font-semibold transition-all cursor-pointer flex-1 sm:flex-initial"
                  >
                    <Mail className="h-4 w-4" />
                    <span>{emailContact}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 8. FREQUENTLY ASKED QUESTIONS (FAQ)                            */}
      {/* ============================================================== */}
      <section className="py-14 sm:py-20 border-b border-border/60 bg-background">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-2 border border-primary/20">
              <HelpCircle className="h-3 w-3" />
              <span>Got Questions?</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Everything you need to know about promoting your brand on DIUSync.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-border/70 bg-card/60 overflow-hidden transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-foreground hover:bg-secondary/40 transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-primary" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-0 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/40">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 9. "WANT TO GET PROMOTED?" CALL-TO-ACTION & HIDDEN FORM        */}
      {/* ============================================================== */}
      <section
        ref={formSectionRef}
        id="apply"
        className="py-14 sm:py-24 bg-gradient-to-b from-muted/20 via-background to-background scroll-mt-12"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          {/* Main CTA Trigger Banner */}
          <div className="rounded-3xl border border-border/80 bg-card/90 backdrop-blur-xl p-8 sm:p-12 shadow-sm text-center relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase border border-primary/20">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Ready to Launch?</span>
              </div>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground tracking-tight max-w-xl mx-auto">
                Want to Get Promoted on DIUSync?
              </h2>

              <p className="text-sm sm:text-base text-muted-foreground max-w-lg mx-auto leading-relaxed">
                Click the button below to open our promotion request form. Enter your details, choose your preferred package, and our team will get in touch directly.
              </p>

              <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleForm}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-7 py-4 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>{showForm ? "Hide Application Form" : "Get Promotion Now"}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      showForm ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>

              {!showForm && (
                <p className="text-xs text-muted-foreground pt-1">
                  Takes less than 2 minutes · No upfront payment required
                </p>
              )}
            </div>
          </div>

          {/* ============================================================== */}
          {/* THE HIDDEN APPLICATION FORM (TOGGLES OPEN/CLOSED)               */}
          {/* ============================================================== */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, y: 20, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 20, height: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-8 overflow-hidden"
              >
                <div className="rounded-3xl border border-border/80 bg-card/90 backdrop-blur-xl p-6 sm:p-10 shadow-lg">
                  {submitted ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-8 sm:py-12 space-y-4"
                    >
                      <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20">
                        <CheckCircle2 className="h-9 w-9" />
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                        Promotion Request Submitted!
                      </h2>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                        Thank you for your interest in partnering with DIUSync. Our admin team has received your campaign request and will contact you via WhatsApp/Phone within 12–24 hours to finalize details and launch your banner.
                      </p>

                      {whatsappContact && (
                        <div className="pt-2">
                          <a
                            href={`https://wa.me/${whatsappContact.replace(/\D/g, "")}?text=${encodeURIComponent(
                              `Hi DIUSync Team, I just submitted a promotion request for brand "${brandName}".`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 transition-all cursor-pointer"
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span>Instant Follow-up on WhatsApp</span>
                          </a>
                        </div>
                      )}

                      <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSubmitted(false);
                            setBrandName("");
                            setContactName("");
                            setPhone("");
                            setEmail("");
                            setWebsiteUrl("");
                            setSelectedPackageId("");
                            setNotes("");
                            setBannerImageUrl("");
                          }}
                          className="px-5 py-2.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-foreground text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                        >
                          Submit Another Request
                        </button>
                        <Link
                          href="/"
                          className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                        >
                          Back to Homepage
                        </Link>
                      </div>
                    </motion.div>
                  ) : (
                    <div>
                      <div className="mb-8 flex items-start justify-between">
                        <div>
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase mb-2 border border-primary/20">
                            <Send className="h-3 w-3" />
                            <span>Application Form</span>
                          </div>
                          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                            Submit Your Promotion Request
                          </h2>
                          <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
                            Fill out the form below. Once received, our administrative team will reach out directly to coordinate banner creatives, dates, and campaign approval.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowForm(false)}
                          className="text-xs text-muted-foreground hover:text-foreground p-2 rounded-lg hover:bg-secondary transition-colors"
                          title="Close Form"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
                        {/* Brand Name & Contact Name */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs sm:text-sm font-semibold text-foreground">
                              Brand / Business Name <span className="text-destructive">*</span>
                            </label>
                            <input
                              type="text"
                              value={brandName}
                              onChange={(e) => setBrandName(e.target.value)}
                              placeholder="e.g. Campus Coffee, DIU Tech Club"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              required
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs sm:text-sm font-semibold text-foreground">
                              Contact Person Name <span className="text-destructive">*</span>
                            </label>
                            <input
                              type="text"
                              value={contactName}
                              onChange={(e) => setContactName(e.target.value)}
                              placeholder="e.g. Tanvir Hasan"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              required
                            />
                          </div>
                        </div>

                        {/* Phone / WhatsApp & Email */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs sm:text-sm font-semibold text-foreground">
                              WhatsApp or Phone Number <span className="text-destructive">*</span>
                            </label>
                            <input
                              type="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="e.g. 01700000000"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              required
                            />
                            <p className="text-[11px] text-muted-foreground">We will contact this number for approval.</p>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs sm:text-sm font-semibold text-foreground">
                              Email Address <span className="text-destructive">*</span>
                            </label>
                            <input
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="e.g. partner@example.com"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              required
                            />
                          </div>
                        </div>

                        {/* Website URL & Package Selector */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs sm:text-sm font-semibold text-foreground">
                              Website or Social Page URL
                            </label>
                            <div className="relative">
                              <input
                                type="url"
                                value={websiteUrl}
                                onChange={(e) => setWebsiteUrl(e.target.value)}
                                placeholder="https://facebook.com/yourbrand"
                                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              />
                              <Globe className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs sm:text-sm font-semibold text-foreground">
                              Select Package <span className="text-destructive">*</span>
                            </label>
                            <select
                              value={selectedPackageId}
                              onChange={(e) => setSelectedPackageId(e.target.value)}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              required
                            >
                              <option value="">-- Choose a Promotion Package --</option>
                              {packages.map((pkg) => (
                                <option key={pkg.id} value={pkg.id}>
                                  {pkg.name} — {pkg.price} ({pkg.duration})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Highlight box if package selected */}
                        {currentPackage && (
                          <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs sm:text-sm text-foreground/90 space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-primary">{currentPackage.name}</span>
                              <span className="font-semibold">{currentPackage.price} / {currentPackage.duration}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">{currentPackage.tagline}</p>
                          </motion.div>
                        )}

                        {/* Campaign Goals / Notes */}
                        <div className="space-y-1.5">
                          <label className="text-xs sm:text-sm font-semibold text-foreground">
                            Campaign Details / Goals
                          </label>
                          <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                            placeholder="Tell us about your offer, target audience, preferred start date, or any special requests..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
                          />
                        </div>

                        {/* Banner / Creative Upload */}
                        <div className="space-y-2">
                          <label className="text-xs sm:text-sm font-semibold text-foreground flex items-center justify-between">
                            <span>Banner or Logo Creative (Optional)</span>
                            <span className="text-[11px] font-normal text-muted-foreground">PNG, JPG, WEBP (Max 10MB)</span>
                          </label>

                          {bannerImageUrl ? (
                            <div className="relative rounded-2xl border border-border overflow-hidden bg-secondary/30 p-2 sm:p-3">
                              <div className="relative h-44 sm:h-52 w-full rounded-xl overflow-hidden bg-black/5 dark:bg-white/5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={bannerImageUrl}
                                  alt="Uploaded promotion banner"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="mt-2 flex items-center justify-between px-1">
                                <span className="text-xs text-muted-foreground truncate max-w-[200px] sm:max-w-xs">
                                  {bannerImageUrl}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setBannerImageUrl("")}
                                  className="inline-flex items-center gap-1 text-xs text-destructive hover:underline cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  <span>Remove Image</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageUpload}
                              />
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploadingImage}
                                className="w-full rounded-2xl border-2 border-dashed border-border hover:border-primary/50 bg-secondary/20 hover:bg-secondary/40 p-6 sm:p-8 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 group"
                              >
                                {uploadingImage ? (
                                  <>
                                    <Loader2 className="h-8 w-8 text-primary animate-spin" />
                                    <span className="text-xs sm:text-sm font-medium text-foreground">
                                      Uploading banner creative...
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                                      <UploadCloud className="h-5 w-5" />
                                    </div>
                                    <div className="text-xs sm:text-sm font-semibold text-foreground">
                                      Click to upload banner image
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                      You can also finalize or change creative during our direct WhatsApp consultation
                                    </p>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Submit Button */}
                        <div className="pt-2">
                          <button
                            type="submit"
                            disabled={submitting || uploadingImage}
                            className="w-full py-3.5 px-6 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm shadow-md shadow-primary/20 transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                          >
                            {submitting ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>Submitting Request...</span>
                              </>
                            ) : (
                              <>
                                <Send className="h-4 w-4" />
                                <span>Send Promotion Request</span>
                              </>
                            )}
                          </button>
                          <p className="text-center text-[11px] text-muted-foreground mt-2.5">
                            Submitting does not automatically charge you. Our admin team will verify and approve before launch.
                          </p>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
