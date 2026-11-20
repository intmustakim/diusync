"use client";

import { useState, useRef, useMemo } from "react";
import Link from "next/link";
import { uploadImageSafe } from "@/lib/image-upload";
import { normalizeMediaUrl } from "@/lib/utils";
import {
  Megaphone,
  CheckCircle2,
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
  Mail,
  MessageCircle,
  HelpCircle,
  Star,
  Zap,
  Target,
  Clock,
  Laptop,
  GraduationCap,
  Building2,
  MousePointerClick,
  FileText,
  ShieldAlert,
  BadgeCheck,
  Rocket,
  Tag,
  RefreshCw,
  Plus,
  Crop as CropIcon,
} from "lucide-react";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";
import { toast } from "sonner";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { dbWrite, useSiteConfig } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { DEFAULT_PROMOTION_PACKAGES } from "@/lib/defaults";
import "./promotion.css";

export default function PromotionPage() {
  useTrackVisit();
  const { config, loading: configLoading } = useSiteConfig();
  const isLoading = useMinLoadingTime(configLoading, 300);

  // Form expansion state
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
  const [cropperOpen, setCropperOpen] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Resolved packages from config or fallback defaults matching reference
  const packages = useMemo(() => {
    if (config?.promotion?.packages && config.promotion.packages.length > 0) {
      return config.promotion.packages;
    }
    return DEFAULT_PROMOTION_PACKAGES;
  }, [config?.promotion?.packages]);

  // Handler to reveal form and scroll smoothly
  const handleOpenForm = (pkgId?: string) => {
    setShowForm(true);
    if (pkgId) {
      setSelectedPackageId(pkgId);
    }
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

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      toast.error("Image file size must be less than 12MB.");
      return;
    }

    setPendingCropFile(file);
    setCropSrc(null);
    setCropperOpen(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCropExistingImage = () => {
    if (!bannerImageUrl) return;
    setPendingCropFile(null);
    setCropSrc(bannerImageUrl);
    setCropperOpen(true);
  };

  const handleCropComplete = async (croppedFile: File) => {
    setUploadingImage(true);
    try {
      const res = await uploadImageSafe(croppedFile);
      if (res.success && res.url) {
        setBannerImageUrl(res.url);
        toast.success("1:1 Cropped banner image uploaded successfully!");
      } else {
        toast.error(res.error || "Failed to upload image. Please try again.");
      }
    } catch {
      toast.error("Network error while uploading image.");
    } finally {
      setUploadingImage(false);
      setPendingCropFile(null);
      setCropSrc(null);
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

  const rawWhatsapp = config?.promotion?.contactWhatsapp || config?.contact?.whatsapp || "8801700000000";
  const cleanWhatsapp = rawWhatsapp.replace(/[^0-9]/g, "");
  const whatsappHref = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent("Hello DIUSync team, I want to promote my brand on DIUSync.")}`;
  const contactEmail = config?.promotion?.contactEmail || config?.contact?.email || "diusync@gmail.com";

  return (
    <div className="flex min-h-screen w-full flex-col items-center bg-background selection:bg-primary/20">
      <main id="top" className="promotion-page w-full">
        <div className="w">
          {/* ============================================================== */}
          {/* HERO SECTION                                                   */}
          {/* ============================================================== */}
          <div className="ph">
            <span className="ey">
              <Megaphone className="i" strokeWidth={1.7} />
              Promotion &amp; brand sponsorship
            </span>
            <h1>
              <span>Promote your brand &amp;</span>
              <span>reach thousands of DIU students.</span>
            </h1>
            <p>
              High-impact banner campaigns and campus brand partnerships designed to connect you directly with students and faculty.
            </p>
            <div className="bt">
              <a
                className="btn p cursor-pointer"
                href="#request"
                onClick={() => handleOpenForm()}
              >
                Want to get promoted?
                <ArrowRight className="i" strokeWidth={1.7} />
              </a>
              <a className="btn" href="#packages">
                Explore packages
              </a>
            </div>
          </div>

          {/* ============================================================== */}
          {/* KEY METRICS GRID                                               */}
          {/* ============================================================== */}
          <div className="st4">
            <div>
              <span className="lb2">
                <Users className="i" strokeWidth={1.7} />
                Campus reach
              </span>
              <b>25,000+</b>
              <small>Active DIU students</small>
            </div>
            <div>
              <span className="lb2">
                <Eye className="i" strokeWidth={1.7} />
                Monthly views
              </span>
              <b>150,000+</b>
              <small>Routine searches</small>
            </div>
            <div>
              <span className="lb2">
                <TrendingUp className="i" strokeWidth={1.7} />
                Prime placement
              </span>
              <b>Top banner</b>
              <small>Homepage top visibility</small>
            </div>
            <div>
              <span className="lb2">
                <Clock className="i" strokeWidth={1.7} />
                Fast launch
              </span>
              <b>&lt; 24 hours</b>
              <small>Review &amp; go-live</small>
            </div>
          </div>

          {/* ============================================================== */}
          {/* SECTION 1: WHY CHOOSE DIUSYNC                                  */}
          {/* ============================================================== */}
          <section className="sec">
            <div className="sh">
              <span className="ey">
                <TrendingUp className="i" strokeWidth={1.7} />
                Unmatched campus impact
              </span>
              <h2>Why brands &amp; clubs choose DIUSync</h2>
              <p>
                DIUSync is the everyday routine companion for students across every department. Here is why partnering with us delivers unmatched results.
              </p>
            </div>
            <div className="g g4">
              <div className="cd">
                <span className="ic">
                  <Clock className="i" strokeWidth={1.7} />
                </span>
                <h3>Daily habit usage</h3>
                <p>
                  Students check their class routine 3 to 5 times a day. Your campaign is seen repeatedly during class gaps, transit, and before exams.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <Target className="i" strokeWidth={1.7} />
                </span>
                <h3>Zero wasted budget</h3>
                <p>
                  100% of our audience are active university students, faculty members, and campus residents. Every single impression is relevant.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <Star className="i" strokeWidth={1.7} />
                </span>
                <h3>Exclusive spotlight</h3>
                <p>
                  We don’t flood users with dozens of tiny ads. Only one premier verified banner is featured at a time to maximize attention and trust.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <MousePointerClick className="i" strokeWidth={1.7} />
                </span>
                <h3>Direct click action</h3>
                <p>
                  Seamless one-click redirection to your WhatsApp chat, Facebook page, store URL, or special student registration landing page.
                </p>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 2: TARGET DEMOGRAPHICS                                 */}
          {/* ============================================================== */}
          <section className="sec">
            <div className="sh">
              <span className="ey">
                <Target className="i" strokeWidth={1.7} />
                Target demographics
              </span>
              <h2>Connect with the right students</h2>
              <p>
                Whatever your business or club offers, DIUSync gives you direct access to highly interested student segments.
              </p>
            </div>
            <div className="g g3">
              <div className="cd">
                <span className="ic">
                  <Laptop className="i" strokeWidth={1.7} />
                </span>
                <h3>Tech, CSE &amp; Software</h3>
                <p className="sb">High disposable interest in tech gear &amp; learning</p>
                <ul className="ls mu">
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>Coding bootcamps &amp; certification courses</span>
                  </li>
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>Laptops, keyboards, gadgets &amp; accessories</span>
                  </li>
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>Internship hiring, hackathons &amp; tech events</span>
                  </li>
                </ul>
              </div>

              <div className="cd">
                <span className="ic">
                  <GraduationCap className="i" strokeWidth={1.7} />
                </span>
                <h3>BBA, Law &amp; Humanities</h3>
                <p className="sb">Active consumer &amp; student community</p>
                <ul className="ls mu">
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>IELTS, GRE &amp; Spoken English academies</span>
                  </li>
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>Apparel, fashion, eyewear &amp; youth brands</span>
                  </li>
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>Student leadership &amp; university festival tickets</span>
                  </li>
                </ul>
              </div>

              <div className="cd">
                <span className="ic">
                  <Building2 className="i" strokeWidth={1.7} />
                </span>
                <h3>Hostels, Food &amp; Local Services</h3>
                <p className="sb">Ashulia &amp; Daffodil Smart City radius</p>
                <ul className="ls mu">
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>Student hostels, bachelor flats &amp; mess</span>
                  </li>
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>Cafes, restaurants, food delivery &amp; snacks</span>
                  </li>
                  <li>
                    <Check className="i" strokeWidth={1.7} />
                    <span>Transport, shuttle services &amp; print stationery</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 3: PRICING PACKAGES                                    */}
          {/* ============================================================== */}
          <section className="sec" id="packages">
            <div className="sh">
              <span className="ey">
                <Tag className="i" strokeWidth={1.7} />
                Transparent pricing
              </span>
              <h2>Select your promotion package</h2>
              <p>
                Choose the package that fits your campaign schedule. Every package includes direct referral buttons, responsive mobile rendering, and fast approval.
              </p>
            </div>
            <div className="g g3">
              {packages.map((pkg, idx) => {
                const isPopular = pkg.popular ?? (idx === 1);
                const pillLabel = pkg.badge || (idx === 0 ? "Event friendly" : idx === 1 ? "Most popular" : "Maximum reach");
                const priceClean = pkg.price.replace(/^৳\s*/, "৳");
                const durationLabel = pkg.duration.startsWith("/") ? pkg.duration : `/ ${pkg.duration.toLowerCase()}`;

                return (
                  <div key={pkg.id || idx} className={`cd pk${isPopular ? " hot" : ""}`}>
                    <div className="tp">
                      <span className="pill">{pillLabel}</span>
                    </div>
                    <h3>{pkg.name}</h3>
                    <p>{pkg.tagline || (idx === 0 ? "Ideal for student ventures, club events & quick campus announcements" : idx === 1 ? "Our most popular package for hostels, coaching, tech brands & campus businesses" : "Long-term partnership with prime placement throughout mid-term or finals")}</p>
                    <div className="pr">
                      {priceClean}
                      <small>{durationLabel}</small>
                    </div>
                    <ul className="ls">
                      {pkg.features.map((feat, fIdx) => (
                        <li key={fIdx}>
                          <Check className="i" strokeWidth={1.7} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <a
                      className="btn cursor-pointer"
                      href="#request"
                      onClick={() => handleOpenForm(pkg.id)}
                    >
                      Choose {pkg.name}
                      <ArrowRight className="i" strokeWidth={1.7} />
                    </a>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 4: WORKFLOW & BANNER GUIDELINES                        */}
          {/* ============================================================== */}
          <section className="sec">
            <div className="sh">
              <span className="ey">
                <RefreshCw className="i" strokeWidth={1.7} />
                Simple workflow
              </span>
              <h2>How the partnership works</h2>
              <p>From your initial proposal to live homepage visibility in 4 transparent steps.</p>
            </div>
            <div className="g g4">
              <div className="cd">
                <div className="nm2">01</div>
                <h3>Select &amp; apply</h3>
                <p>Choose your desired package, fill in your brand details and phone number in our quick 1-minute form below.</p>
              </div>
              <div className="cd">
                <div className="nm2">02</div>
                <h3>Direct contact</h3>
                <p>Our team reaches out to you within 12–24 hours via WhatsApp or Phone to verify banner design and details.</p>
              </div>
              <div className="cd">
                <div className="nm2">03</div>
                <h3>Admin approval</h3>
                <p>Once confirmed, the admin approves your campaign and immediately launches your banner live on DIUSync.</p>
              </div>
              <div className="cd">
                <div className="nm2">04</div>
                <h3>Student leads</h3>
                <p>Enjoy continuous student impressions and direct visitor traffic to your website, social page, or WhatsApp.</p>
              </div>
            </div>

            <div className="bs" style={{ marginTop: "12px" }}>
              <div className="cd sub">
                <span className="ey" style={{ marginBottom: "14px" }}>
                  <ImageIcon className="i" strokeWidth={1.7} />
                  Banner specifications
                </span>
                <h3 style={{ fontSize: "24px" }}>Creative guidelines for maximum clicks</h3>
                <p>To ensure your banner looks sharp on mobile screens and high-resolution Retina laptops, follow these specifications:</p>
                <div className="kv">
                  <div>
                    <b>Dimensions:</b> 1200 × 450 px (or 16:9 ratio landscape)
                  </div>
                  <div>
                    <b>Formats:</b> High-res PNG, JPG, or WEBP (under 10MB)
                  </div>
                  <div>
                    <b>Pro tip:</b> Add a student discount or promo code (e.g., “DIUYS”) for 3x higher click-through.
                  </div>
                </div>
              </div>

              <div className="cd">
                <span className="ic">
                  <FileText className="i" strokeWidth={1.7} />
                </span>
                <h3>Need banner design assistance?</h3>
                <p>
                  Don’t have a banner ready yet? Don’t worry! You can submit the request now with your brand name, and our team will help you format it during our WhatsApp consultation.
                </p>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 5: TRUST, POLICIES & HELPLINE                          */}
          {/* ============================================================== */}
          <section className="sec">
            <div className="sh">
              <span className="ey">
                <ShieldCheck className="i" strokeWidth={1.7} />
                Trust &amp; community standards
              </span>
              <h2>Promotion policies &amp; integrity standards</h2>
              <p>
                We maintain high trust across the DIU campus. Every promotion is reviewed by our admin team to ensure genuine student value, safety, and community transparency.
              </p>
            </div>
            <div className="g pol">
              <div className="cd">
                <div className="tp2">
                  <span className="ic">
                    <BadgeCheck className="i" strokeWidth={1.7} />
                  </span>
                  <span>Value first</span>
                </div>
                <h3>Genuine student relevance</h3>
                <p>All campaigns must provide authentic value, student discounts, or campus-relevant services that genuinely benefit DIU students and faculty.</p>
              </div>

              <div className="cd">
                <div className="tp2">
                  <span className="ic">
                    <ShieldAlert className="i" strokeWidth={1.7} />
                  </span>
                  <span>Zero spam</span>
                </div>
                <h3>Strict safety &amp; ethics</h3>
                <p>Misleading, illegal, political, gambling, or adult promotional content is strictly prohibited. We protect our student community with zero tolerance.</p>
              </div>

              <div className="cd">
                <div className="tp2">
                  <span className="ic">
                    <Tag className="i" strokeWidth={1.7} />
                  </span>
                  <span>Transparent</span>
                </div>
                <h3>Clear community labeling</h3>
                <p>Every live homepage campaign clearly features a ‘Sponsored’ or ‘Campus Partner’ badge to preserve editorial integrity and student trust.</p>
              </div>

              <div className="cd">
                <div className="tp2">
                  <span className="ic">
                    <Clock className="i" strokeWidth={1.7} />
                  </span>
                  <span>Fast turnaround</span>
                </div>
                <h3>12–24h direct review</h3>
                <p>Our admin team reviews every incoming proposal and contacts you via WhatsApp or Phone to verify banners, target dates, and offer details.</p>
              </div>

              <div className="cd w">
                <div className="tp2">
                  <span className="ic">
                    <Zap className="i" strokeWidth={1.7} />
                  </span>
                  <span>Zero downtime</span>
                </div>
                <h3>One-click admin approval &amp; live sync</h3>
                <p>Once terms and creatives are mutually agreed upon, our administrative panel approves and deploys your campaign directly to the homepage instantly in real time.</p>
              </div>
            </div>

            <div className="tm2 promo-terms">
              <h3>
                <FileText className="i" strokeWidth={1.7} />
                Official partnership terms
              </h3>
              <ul>
                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>All promotional campaigns must provide genuine value, student discounts, or campus-relevant services to DIU students.</span>
                </li>
                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>Misleading, illegal, political, gambling, or adult promotional content is strictly prohibited.</span>
                </li>
                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>Every live campaign clearly displays a ‘Sponsored’ or ‘Partner’ badge to uphold community trust and transparency.</span>
                </li>
                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>Our team reviews requests and contacts applicants within 12–24 hours via WhatsApp or Phone to verify banner creative and terms.</span>
                </li>
                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>Promotion banners are activated on the homepage as soon as the mutual agreement is approved by the admin team.</span>
                </li>
              </ul>
            </div>

            <div className="sup">
              <div>
                <div className="on2">
                  <i />
                  Direct maintainer desk · Typical response &lt; 1 hour
                </div>
                <h3>Have custom sponsorship questions or need design help?</h3>
                <p>
                  Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly.
                </p>
              </div>
              <div className="r">
                <a className="btn p" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="i" strokeWidth={1.7} />
                  WhatsApp chat
                </a>
                <a className="btn" href={`mailto:${contactEmail}`}>
                  <Mail className="i" strokeWidth={1.7} />
                  {contactEmail}
                </a>
              </div>
            </div>
          </section>
        </div>

        {/* ============================================================== */}
        {/* SECTION 6: FAQ ACCORDION                                       */}
        {/* ============================================================== */}
        <section className="sec" id="faq">
          <div className="w fq">
            <div className="hd">
              <div>
                <span className="ey" style={{ marginBottom: "12px" }}>
                  <HelpCircle className="i" strokeWidth={1.7} />
                  Got questions?
                </span>
                <h2>Frequently asked questions</h2>
                <p>Everything you need to know about promoting your brand on DIUSync.</p>
              </div>
            </div>
            <div className="qs">
              <details name="faq" open>
                <summary>
                  <span className="tx">Who is eligible to promote on DIUSync?</span>
                  <span className="pl">
                    <Plus className="i" strokeWidth={1.7} />
                  </span>
                </summary>
                <div className="an">
                  Any business, startup, campus club, coaching academy, hostel, cafe, or tech brand offering services, products, or discounts relevant to Daffodil International University students and staff can promote with us. Content must adhere to university guidelines.
                </div>
              </details>

              <details name="faq">
                <summary>
                  <span className="tx">How fast will my banner go live after submitting the form?</span>
                  <span className="pl">
                    <Plus className="i" strokeWidth={1.7} />
                  </span>
                </summary>
                <div className="an">
                  Our team contacts you within 12–24 hours to verify details. Once the admin approves, your banner goes live on the homepage right away.
                </div>
              </details>

              <details name="faq">
                <summary>
                  <span className="tx">Can I update my banner image or link during the campaign?</span>
                  <span className="pl">
                    <Plus className="i" strokeWidth={1.7} />
                  </span>
                </summary>
                <div className="an">
                  Yes. Contact the maintainers on WhatsApp and we can update your banner image or link while the campaign is running.
                </div>
              </details>

              <details name="faq">
                <summary>
                  <span className="tx">What payment methods are supported?</span>
                  <span className="pl">
                    <Plus className="i" strokeWidth={1.7} />
                  </span>
                </summary>
                <div className="an">
                  Payment details are shared by our team during the WhatsApp consultation, after your proposal is approved.
                </div>
              </details>

              <details name="faq">
                <summary>
                  <span className="tx">Do you offer custom packages for semester-long or year-round partnerships?</span>
                  <span className="pl">
                    <Plus className="i" strokeWidth={1.7} />
                  </span>
                </summary>
                <div className="an">
                  Yes. For semester-long or year-round partnerships, reach out through the maintainer desk and we will prepare a custom plan.
                </div>
              </details>
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* SECTION 7: CALL TO ACTION & CAMPAIGN REQUEST FORM              */}
        {/* ============================================================== */}
        <section className="sec" id="request">
          <div className="w">
            <div className="cta">
              <div>
                <span className="ey" style={{ color: "inherit", opacity: 0.7, marginBottom: "12px" }}>
                  <Rocket className="i" strokeWidth={1.7} />
                  Ready to launch?
                </span>
                <h2>Want to get promoted on DIUSync?</h2>
                <p>
                  Click the button below to open our promotion request form. Enter your details, choose your preferred package, and our team will get in touch directly.
                </p>
                <span className="nt2">Takes less than 2 minutes · No upfront payment required</span>
              </div>
              <div className="r">
                <button
                  type="button"
                  className="btn p cursor-pointer"
                  onClick={handleToggleForm}
                >
                  {showForm ? "Close request form" : "Open request form"}
                  <ArrowRight className="i" strokeWidth={1.7} />
                </button>
              </div>
            </div>

            {/* REQUEST FORM MODAL / CARD */}
            {showForm && (
              <div
                ref={formSectionRef}
                className="cd"
                style={{
                  marginTop: "24px",
                  padding: "28px",
                  borderRadius: "20px",
                }}
              >
                {submitted ? (
                  <div style={{ textAlign: "center", padding: "32px 16px" }}>
                    <div
                      style={{
                        width: "56px",
                        height: "56px",
                        borderRadius: "50%",
                        background: "color-mix(in srgb, var(--ok) 15%, transparent)",
                        color: "var(--ok)",
                        display: "grid",
                        placeItems: "center",
                        margin: "0 auto 16px",
                      }}
                    >
                      <CheckCircle2 style={{ width: "32px", height: "32px" }} />
                    </div>
                    <h3 style={{ fontSize: "24px", fontWeight: "700", marginBottom: "8px" }}>
                      Promotion Request Submitted!
                    </h3>
                    <p style={{ color: "var(--mut)", maxWidth: "48ch", margin: "0 auto 20px" }}>
                      Thank you for submitting your promotion campaign. Our team will review your proposal and contact you via WhatsApp within 12–24 hours.
                    </p>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setSubmitted(false);
                        setShowForm(false);
                      }}
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} style={{ display: "grid", gap: "20px" }}>
                    <div style={{ borderBottom: "1px solid var(--bd)", paddingBottom: "16px" }}>
                      <h3 style={{ fontSize: "22px", fontWeight: "700" }}>Promotion Campaign Request</h3>
                      <p style={{ color: "var(--mut)", fontSize: "14px", marginTop: "4px" }}>
                        Fill in your brand and contact information. No upfront payment required.
                      </p>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                        gap: "16px",
                      }}
                    >
                      <div>
                        <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                          Brand / Business Name *
                        </label>
                        <div className="fl">
                          <input
                            type="text"
                            placeholder="e.g. CodeCraft Academy or Green Mess"
                            value={brandName}
                            onChange={(e) => setBrandName(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                          Contact Person Name *
                        </label>
                        <div className="fl">
                          <input
                            type="text"
                            placeholder="e.g. Tanvir Ahmed"
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                        gap: "16px",
                      }}
                    >
                      <div>
                        <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                          WhatsApp / Phone Number *
                        </label>
                        <div className="fl">
                          <input
                            type="tel"
                            placeholder="e.g. 01700000000"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                          Email Address *
                        </label>
                        <div className="fl">
                          <input
                            type="email"
                            placeholder="e.g. contact@brand.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Website or Facebook Page URL (optional)
                      </label>
                      <div className="fl">
                        <input
                          type="url"
                          placeholder="e.g. https://facebook.com/yourpage"
                          value={websiteUrl}
                          onChange={(e) => setWebsiteUrl(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Select Package *
                      </label>
                      <div className="fl">
                        <select
                          value={selectedPackageId}
                          onChange={(e) => setSelectedPackageId(e.target.value)}
                          required
                          style={{ cursor: "pointer" }}
                        >
                          <option value="">-- Choose a package --</option>
                          {packages.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.price} {p.duration ? `/ ${p.duration}` : ""})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Banner Image (optional)
                      </label>
                      <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                        {bannerImageUrl && (
                          <div
                            style={{
                              width: "48px",
                              height: "48px",
                              borderRadius: "10px",
                              overflow: "hidden",
                              border: "1px solid var(--bd)",
                              flexShrink: 0,
                            }}
                          >
                            <img
                              src={normalizeMediaUrl(bannerImageUrl)}
                              alt="Banner Preview"
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          </div>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileSelect}
                          style={{ display: "none" }}
                        />
                        <button
                          type="button"
                          className="btn"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingImage}
                        >
                          {uploadingImage ? <Loader2 className="i animate-spin" /> : <UploadCloud className="i" strokeWidth={1.7} />}
                          {bannerImageUrl ? "Change banner image" : "Upload banner image (1:1 / Square)"}
                        </button>
                        {bannerImageUrl && (
                          <>
                            <button
                              type="button"
                              className="btn"
                              onClick={handleCropExistingImage}
                              disabled={uploadingImage}
                              title="Crop image in 1:1 ratio"
                            >
                              <CropIcon className="i" strokeWidth={1.7} />
                              Crop 1:1
                            </button>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => setBannerImageUrl("")}
                              title="Remove banner image"
                            >
                              <X className="i" strokeWidth={1.7} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "6px" }}>
                        Additional Notes / Special Offers (optional)
                      </label>
                      <div className="fl" style={{ height: "auto", padding: "10px 14px" }}>
                        <textarea
                          placeholder="Add any specific discount codes, target department preferences, or campaign dates..."
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          rows={3}
                          style={{
                            width: "100%",
                            background: "none",
                            border: 0,
                            outline: 0,
                            color: "var(--fg)",
                            resize: "vertical",
                            fontFamily: "inherit",
                            fontSize: "14px",
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "12px" }}>
                      <button type="button" className="btn" onClick={() => setShowForm(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="btn p" disabled={submitting}>
                        {submitting ? <Loader2 className="i animate-spin" /> : <Send className="i" strokeWidth={1.7} />}
                        Submit Campaign Request
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      <SiteFooter />

      {/* 1:1 Image Cropper Modal */}
      <ImageCropperModal
        isOpen={cropperOpen}
        onClose={() => {
          setCropperOpen(false);
          setPendingCropFile(null);
          setCropSrc(null);
        }}
        imageFile={pendingCropFile}
        imageSrc={cropSrc}
        onCropComplete={handleCropComplete}
        circularMaskDefault={false}
        title="Crop Banner Image (1:1 Ratio)"
      />
    </div>
  );
}
