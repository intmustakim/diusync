"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Send,
  Mail,
  Copy,
  Check,
  Building2,
  Share2,
  Bug,
  Users,
  ChevronDown,
  Upload,
  ImageIcon,
  X,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Crop as CropIcon,
} from "lucide-react";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";
import { toast } from "sonner";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { dbWrite, useSiteConfig } from "@/lib/db";
import { uploadImageSafe } from "@/lib/image-upload";
import "./contact.css";

export default function ContactPage() {
  useTrackVisit();
  const { config } = useSiteConfig();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    category: "General inquiry",
    subject: "",
    message: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [errors, setErrors] = useState<{
    name?: boolean;
    email?: boolean;
    message?: boolean;
    file?: boolean;
  }>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const contactData = config.contact || {};
  const recipientEmail = contactData.receiveEmail || contactData.email || "contact@diusync.com";
  const rawWhatsapp = contactData.whatsapp?.trim();
  let whatsappUrl = "https://wa.me/mustakim.error";
  if (rawWhatsapp) {
    const cleaned = rawWhatsapp.replace(/^h+ttp/i, "http").trim();
    if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
      whatsappUrl = cleaned;
    } else if (cleaned.includes("wa.me/")) {
      whatsappUrl = `https://${cleaned.slice(cleaned.indexOf("wa.me/"))}`;
    } else if (/^\+?[0-9]+$/.test(cleaned.replace(/\s+/g, ""))) {
      whatsappUrl = `https://wa.me/${cleaned.replace(/[^0-9]/g, "")}`;
    } else if (cleaned) {
      whatsappUrl = `https://wa.me/${cleaned}`;
    }
  }
  const whatsappDisplay = whatsappUrl;

  const rawTelegram = contactData.telegram?.trim();
  let telegramUrl = "https://t.me/diusync_gc";
  if (rawTelegram) {
    const cleaned = rawTelegram.replace(/^h+ttp/i, "http").trim();
    if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
      telegramUrl = cleaned;
    } else if (cleaned.includes("t.me/")) {
      telegramUrl = `https://${cleaned.slice(cleaned.indexOf("t.me/"))}`;
    } else if (cleaned) {
      telegramUrl = `https://t.me/${cleaned.replace(/^@/, "")}`;
    }
  }
  const telegramDisplay = telegramUrl;

  const facebookUrl = contactData.facebook?.trim() || "https://facebook.com/diusync";

  const handleCopyEmail = () => {
    try {
      navigator.clipboard.writeText(recipientEmail);
      setCopiedEmail(true);
      toast.success("Support email copied to clipboard!");
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      toast.error("Could not copy email");
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      if (filePreview) URL.revokeObjectURL(filePreview);
      setSelectedFile(null);
      setFilePreview(null);
      setErrors((prev) => ({ ...prev, file: false }));
      return;
    }

    const isValidType = /^image\/(png|jpe?g|webp)$/i.test(file.type);
    const isValidSize = file.size <= 12 * 1024 * 1024;

    if (!isValidType || !isValidSize) {
      setSelectedFile(null);
      setFilePreview(null);
      setErrors((prev) => ({ ...prev, file: true }));
      toast.error("Please upload a PNG, JPG, or WebP image under 12MB.");
      return;
    }

    setErrors((prev) => ({ ...prev, file: false }));
    setSelectedFile(file);
    setFilePreview(URL.createObjectURL(file));
  };

  const handleCropComplete = (croppedFile: File, previewUrl: string) => {
    if (filePreview) URL.revokeObjectURL(filePreview);
    setSelectedFile(croppedFile);
    setFilePreview(previewUrl);
    toast.success("Attachment cropped in 1:1 ratio!");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nameValid = Boolean(form.name.trim());
    const messageValid = Boolean(form.message.trim());
    const emailValid =
      !form.email.trim() ||
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim());

    if (!nameValid || !messageValid || !emailValid) {
      setErrors({
        name: !nameValid,
        message: !messageValid,
        email: !emailValid,
        file: errors.file,
      });
      toast.error("Please fix the highlighted fields in the form.");
      return;
    }

    setSubmitting(true);

    try {
      let uploadedImageUrl: string | undefined = undefined;

      if (selectedFile) {
        const uploadRes = await uploadImageSafe(selectedFile);
        if (uploadRes.success && uploadRes.url) {
          uploadedImageUrl = uploadRes.url;
        }
      }

      await dbWrite.saveContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        category: form.category,
        subject: form.subject.trim() || "General inquiry",
        message: form.message.trim(),
        imageUrl: uploadedImageUrl,
      });

      setSubmitted(true);
      setForm({
        name: "",
        email: "",
        phone: "",
        category: "General inquiry",
        subject: "",
        message: "",
      });
      setSelectedFile(null);
      setErrors({});
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success("Message sent. We’ll get back to you soon!");
      setTimeout(() => setSubmitted(false), 5000);
    } catch {
      toast.error("Could not send message. Please check your connection.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="flex-1 w-full contact-page">
        <div className="w">
          {/* ============================================================== */}
          {/* HERO SECTION                                                   */}
          {/* ============================================================== */}
          <div className="ph">
            <span className="ey">
              <MessageSquare className="i" strokeWidth={1.7} />
              We’re here to help
            </span>
            <h1>
              <span>Get in touch with</span>
              <span>Team DIUSync.</span>
            </h1>
          </div>

          {/* ============================================================== */}
          {/* MAIN 2-COLUMN CONTACT LAYOUT                                   */}
          {/* ============================================================== */}
          <div className="ct">
            {/* ASIDE: DIRECT CHANNELS */}
            <aside className="sd">
              <span className="ey">Direct channels</span>
              <h2>Connect with us</h2>
              <p>Reach out directly across any of our official channels or social platforms.</p>
              
              <div className="stk">
                {/* WhatsApp */}
                <div className="cc2">
                  <span className="ic">
                    <MessageSquare className="i" strokeWidth={1.7} />
                  </span>
                  <div>
                    <h3>WhatsApp<span className="tg">Fast response</span></h3>
                    <p>Chat directly with our maintainers</p>
                    <div className="lk">
                      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                        {whatsappDisplay}
                      </a>
                      <ExternalLink className="i" strokeWidth={1.7} />
                    </div>
                  </div>
                </div>

                {/* Telegram */}
                <div className="cc2">
                  <span className="ic">
                    <Send className="i" strokeWidth={1.7} />
                  </span>
                  <div>
                    <h3>Telegram</h3>
                    <p>Direct messaging and updates channel</p>
                    <div className="lk">
                      <a href={telegramUrl} target="_blank" rel="noopener noreferrer">
                        {telegramDisplay}
                      </a>
                      <ExternalLink className="i" strokeWidth={1.7} />
                    </div>
                  </div>
                </div>

                {/* Email Address */}
                <div className="cc2">
                  <span className="ic">
                    <Mail className="i" strokeWidth={1.7} />
                  </span>
                  <div>
                    <h3>Email address</h3>
                    <p>Inquiries, sponsorships &amp; academic suggestions</p>
                    <div className="lk">
                      <a href={`mailto:${recipientEmail}`}>{recipientEmail}</a>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        aria-label="Copy email"
                      >
                        {copiedEmail ? (
                          <Check className="i text-emerald-500" strokeWidth={1.7} />
                        ) : (
                          <Copy className="i" strokeWidth={1.7} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Campus Location */}
                <div className="cc2">
                  <span className="ic">
                    <Building2 className="i" strokeWidth={1.7} />
                  </span>
                  <div>
                    <h3>Campus location</h3>
                    <p>Daffodil International University</p>
                  </div>
                </div>

                {/* Social Communities */}
                <div className="so">
                  <h3>
                    <Share2 className="i" strokeWidth={1.7} />
                    Social communities
                  </h3>
                  <div>
                    <a className="sc" href={facebookUrl} target="_blank" rel="noopener noreferrer">
                      Facebook
                      <ExternalLink className="i" strokeWidth={1.7} />
                    </a>
                    <a className="sc" href={telegramUrl} target="_blank" rel="noopener noreferrer">
                      Telegram
                      <ExternalLink className="i" strokeWidth={1.7} />
                    </a>
                  </div>
                </div>

                {/* Report a Problem / Bug */}
                <div className="nl">
                  <div className="h">
                    <span className="ic">
                      <Bug className="i" strokeWidth={1.7} />
                    </span>
                    <h3>Report a problem / bug</h3>
                  </div>
                  <p>Found a glitch, routine conflict, or layout issue? Select the affected page and attach a screenshot.</p>
                  <Link className="act" href="/bug">
                    Open bug reporter
                    <ArrowRight className="i" strokeWidth={1.7} />
                  </Link>
                </div>

                {/* Meet the Contributors */}
                <div className="nl">
                  <div className="h">
                    <span className="ic">
                      <Users className="i" strokeWidth={1.7} />
                    </span>
                    <h3>Meet the contributors</h3>
                  </div>
                  <p>DIUSync is created and maintained with dedication by community developers and campus leaders.</p>
                  <Link className="act" href="/contributors">
                    View contributors directory
                    <ArrowRight className="i" strokeWidth={1.7} />
                  </Link>
                </div>
              </div>
            </aside>

            {/* FORM WRAPPER */}
            <div className="fmw">
              <form className="fm" onSubmit={handleSubmit} noValidate>
                <div className="hd3">
                  <h2>Send a message</h2>
                  <span className="live">
                    <i />
                    Live admin sync
                  </span>
                </div>
                <p className="sub2">Fill out the form below. You can also upload a screenshot of your routine or issue.</p>
                
                <div className="fg2 two">
                  {/* Name */}
                  <label className={`fd ${errors.name ? "bad" : ""}`}>
                    <span>
                      Your full name <em>*</em>
                    </span>
                    <div className="fl">
                      <input
                        placeholder="e.g. John Doe"
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => {
                          setForm({ ...form, name: e.target.value });
                          if (errors.name) setErrors((prev) => ({ ...prev, name: false }));
                        }}
                      />
                    </div>
                    {errors.name && (
                      <div className="er">
                        <AlertTriangle className="i" strokeWidth={1.7} />
                        Please enter your name.
                      </div>
                    )}
                  </label>

                  {/* Email */}
                  <label className={`fd ${errors.email ? "bad" : ""}`}>
                    <span>
                      Email address <em>(optional)</em>
                    </span>
                    <div className="fl">
                      <input
                        type="email"
                        placeholder="student@diu.edu.bd"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => {
                          setForm({ ...form, email: e.target.value });
                          if (errors.email) setErrors((prev) => ({ ...prev, email: false }));
                        }}
                      />
                    </div>
                    {errors.email && (
                      <div className="er">
                        <AlertTriangle className="i" strokeWidth={1.7} />
                        Enter a valid email address.
                      </div>
                    )}
                  </label>

                  {/* Phone */}
                  <label className="fd">
                    <span>
                      Phone / WhatsApp <em>(optional)</em>
                    </span>
                    <div className="fl">
                      <input
                        type="tel"
                        placeholder="+880 1XXXXXXXXX"
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      />
                    </div>
                  </label>

                  {/* Inquiry Category */}
                  <label className="fd">
                    <span>Inquiry category</span>
                    <div className="sl">
                      <div className="fl">
                        <select
                          value={form.category}
                          onChange={(e) => setForm({ ...form, category: e.target.value })}
                        >
                          <option value="General inquiry">General inquiry</option>
                          <option value="Routine correction">Routine correction</option>
                          <option value="Bug report">Bug report</option>
                          <option value="Feature request">Feature request</option>
                          <option value="Sponsorship & promotion">Sponsorship &amp; promotion</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <ChevronDown className="i" strokeWidth={1.7} />
                    </div>
                  </label>

                  {/* Subject */}
                  <label className="fd full">
                    <span>Subject</span>
                    <div className="fl">
                      <input
                        placeholder="e.g. Conflict in Section 60_A Friday Class"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      />
                    </div>
                  </label>

                  {/* Message */}
                  <label className={`fd full ${errors.message ? "bad" : ""}`}>
                    <span>
                      Your message <em>*</em>
                    </span>
                    <div className="fl ta">
                      <textarea
                        placeholder="Describe your inquiry, issue details, or thoughts…"
                        value={form.message}
                        onChange={(e) => {
                          setForm({ ...form, message: e.target.value });
                          if (errors.message) setErrors((prev) => ({ ...prev, message: false }));
                        }}
                      />
                    </div>
                    {errors.message && (
                      <div className="er">
                        <AlertTriangle className="i" strokeWidth={1.7} />
                        Please write a message.
                      </div>
                    )}
                  </label>

                  {/* File Upload */}
                  <div className={`fd full ${errors.file ? "bad" : ""}`}>
                    <span>
                      Attach screenshot or image <em>(optional)</em>
                    </span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/png,image/jpeg,image/webp"
                      hidden
                      onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                    />

                    {!selectedFile ? (
                      <div
                        className="dz"
                        tabIndex={0}
                        role="button"
                        aria-label="Attach a screenshot"
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.add("dr");
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.remove("dr");
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.remove("dr");
                          const dropped = e.dataTransfer.files?.[0];
                          if (dropped) handleFileChange(dropped);
                        }}
                      >
                        <span className="ic">
                          <Upload className="i" strokeWidth={1.7} />
                        </span>
                        <b>Click or drag to attach a screenshot</b>
                        <small>PNG, JPG, or WebP up to 10MB</small>
                      </div>
                    ) : (
                      <div className="fc on" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        {filePreview && (
                          <div
                            style={{
                              width: "38px",
                              height: "38px",
                              borderRadius: "8px",
                              overflow: "hidden",
                              border: "1px solid var(--bd)",
                              flexShrink: 0,
                            }}
                          >
                            <img
                              src={filePreview}
                              alt="Attachment Preview"
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {selectedFile.name}
                          </span>
                          <small>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</small>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCropperOpen(true)}
                          aria-label="Crop in 1:1 ratio"
                          title="Crop in 1:1 ratio"
                          style={{
                            padding: "6px 10px",
                            borderRadius: "8px",
                            border: "1px solid var(--bd)",
                            background: "var(--card-sub)",
                            color: "var(--fg)",
                            fontSize: "12px",
                            fontWeight: 600,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            cursor: "pointer",
                          }}
                        >
                          <CropIcon style={{ width: "14px", height: "14px", color: "var(--ok)" }} />
                          Crop 1:1
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFileChange(null)}
                          aria-label="Remove file"
                        >
                          <X className="i" strokeWidth={1.7} />
                        </button>
                      </div>
                    )}

                    {errors.file && (
                      <div className="er">
                        <AlertTriangle className="i" strokeWidth={1.7} />
                        Use a PNG, JPG or WebP file under 10MB.
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Row */}
                <div className="sb">
                  <button className="btn p" type="submit" disabled={submitting}>
                    <Send className="i" strokeWidth={1.7} />
                    {submitting ? "Sending..." : "Send message"}
                  </button>
                  <span className={`ok ${submitted ? "on" : ""}`} role="status">
                    <CheckCircle2 className="i" strokeWidth={1.7} />
                    Message sent. We’ll get back to you soon.
                  </span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter showVisitorStats={true} />

      {/* 1:1 Image Cropper Modal */}
      <ImageCropperModal
        isOpen={cropperOpen}
        onClose={() => setCropperOpen(false)}
        imageFile={selectedFile}
        onCropComplete={handleCropComplete}
        circularMaskDefault={false}
        title="Crop Attachment (1:1 Ratio)"
      />
    </div>
  );
}
