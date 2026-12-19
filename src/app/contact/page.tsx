"use client";

import { useState, useRef, useEffect } from "react";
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
  CloudUpload,
  X,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { dbWrite, useSiteConfig } from "@/lib/db";
import { uploadImageSafe } from "@/lib/image-upload";
import "./contact.css";

const CATEGORIES: [string, string][] = [
  ["General inquiry", "e.g. Question about the website"],
  ["Routine correction", "e.g. Conflict in Section 60_A Friday class"],
  ["Bug report", "e.g. Routine page not loading on mobile"],
  ["Feature suggestion", "e.g. Add a dark mode for exam routine"],
  ["Sponsorship / promotion", "e.g. Banner package for our club"],
  ["CR or faculty verification", "e.g. Verify my CR access for 48_K"],
  ["Other", "e.g. Something else"],
];

function formatFileSize(bytes: number): string {
  if (bytes >= 1048576) {
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function ContactPage() {
  useTrackVisit();
  const { config } = useSiteConfig();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    category: CATEGORIES[0][0],
    subject: "",
    message: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    phone?: string;
    message?: string;
    file?: string;
  }>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sendSectionRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);

  const contactData = config.contact || {};
  const recipientEmail = contactData.receiveEmail || contactData.email || "contact@diusync.com";

  const rawWhatsapp = contactData.whatsapp?.trim();
  let whatsappUrl = "";
  if (rawWhatsapp) {
    const cleaned = rawWhatsapp.replace(/^h+ttp/i, "http").trim();
    if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
      whatsappUrl = cleaned;
    } else if (cleaned.includes("wa.me/")) {
      whatsappUrl = `https://${cleaned.slice(cleaned.indexOf("wa.me/"))}`;
    } else if (/^\+?[0-9\s-]{7,}$/.test(cleaned)) {
      whatsappUrl = `https://wa.me/${cleaned.replace(/[^0-9]/g, "")}`;
    }
  }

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

  const facebookUrl = contactData.facebook?.trim() || "https://facebook.com/diusync";

  const subjectPlaceholder =
    CATEGORIES.find(([cat]) => cat === form.category)?.[1] || CATEGORIES[0][1];

  const handleCopyEmail = () => {
    try {
      navigator.clipboard.writeText(recipientEmail);
      setCopiedEmail(true);
      toast.success("Email copied");
      setTimeout(() => setCopiedEmail(false), 1600);
    } catch {
      toast.error("Could not copy");
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      if (filePreview) URL.revokeObjectURL(filePreview);
      setSelectedFile(null);
      setFilePreview(null);
      setErrors((prev) => ({ ...prev, file: undefined }));
      return;
    }

    const isValidType = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
    const isValidSize = file.size <= 10 * 1024 * 1024;

    if (!isValidType) {
      setSelectedFile(null);
      setFilePreview(null);
      setErrors((prev) => ({ ...prev, file: "Use a PNG, JPG, or WebP image." }));
      return;
    }

    if (!isValidSize) {
      setSelectedFile(null);
      setFilePreview(null);
      setErrors((prev) => ({ ...prev, file: "The image must be under 10MB." }));
      return;
    }

    if (filePreview) URL.revokeObjectURL(filePreview);
    setErrors((prev) => ({ ...prev, file: undefined }));
    setSelectedFile(file);
    setFilePreview(URL.createObjectURL(file));
  };

  // Support Ctrl+V screenshot paste
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image/") === 0) {
          const pasted = items[i].getAsFile();
          if (pasted && !selectedFile) {
            handleFileChange(pasted);
            toast.success("Screenshot pasted");
          }
          break;
        }
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFile, filePreview]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const n = form.name.trim();
    const em = form.email.trim();
    const ph = form.phone.trim();
    const m = form.message.trim();
    const digits = ph.replace(/\D/g, "");

    const nextErrors: {
      name?: string;
      email?: string;
      phone?: string;
      message?: string;
      file?: string;
    } = { file: errors.file };

    if (n.length < 2) nextErrors.name = "Please enter your name.";
    if (em && !(em.indexOf("@") > 0 && em.split("@")[1]?.includes("."))) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (ph && (digits.length < 10 || digits.length > 14)) {
      nextErrors.phone = "Enter a valid phone number.";
    }
    if (m.length < 10) nextErrors.message = "Please write at least 10 characters.";

    setErrors(nextErrors);

    if (nextErrors.name) {
      nameInputRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailInputRef.current?.focus();
      return;
    }
    if (nextErrors.phone) {
      phoneInputRef.current?.focus();
      return;
    }
    if (nextErrors.message) {
      messageInputRef.current?.focus();
      return;
    }

    setSubmitting(true);

    try {
      let uploadedImageUrl: string | undefined = undefined;

      if (selectedFile) {
        const uploadRes = await uploadImageSafe(selectedFile);
        if (!uploadRes.success || !uploadRes.url) {
          toast.error(uploadRes.error || "Could not upload screenshot. Please try again.");
          setSubmitting(false);
          return;
        }
        uploadedImageUrl = uploadRes.url;
      }

      await dbWrite.saveContactMessage({
        name: n,
        email: em,
        phone: ph,
        category: form.category,
        subject: form.subject.trim() || form.category,
        message: m,
        imageUrl: uploadedImageUrl,
      });

      setSubmitted(true);
      setForm({
        name: "",
        email: "",
        phone: "",
        category: CATEGORIES[0][0],
        subject: "",
        message: "",
      });
      handleFileChange(null);
      setErrors({});
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (sendSectionRef.current) {
        window.scrollTo({
          top: sendSectionRef.current.offsetTop - 90,
          behavior: "smooth",
        });
      }
    } catch {
      toast.error("Could not send. Please try again or use WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="contact-page flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="flex-1">
        <div className="w">
          <div className="ct-h">
            <span className="ct-ey">
              <MessageSquare className="i" />
              We’re here to help
            </span>
            <h1>
              Get in touch with <mark>Team DIUSync.</mark>
            </h1>
          </div>

          <div className="ct-lay">
            {/* Left Column: Direct Channels */}
            <div className="ct-l">
              <small className="k">Direct channels</small>
              <h2>Connect with us</h2>
              <p>Reach out directly across any of our official channels or social platforms.</p>

              <div className="ct-ls">
                {/* WhatsApp */}
                {whatsappUrl && (
                  <div className="ct-c">
                    <span className="ct-ic">
                      <MessageSquare className="i" />
                    </span>
                    <div className="ct-b">
                      <div className="ct-t">
                        <b>WhatsApp</b>
                        <span className="ct-bg">Fast response</span>
                      </div>
                      <p>Chat directly with our maintainers</p>
                      <div className="ct-v">
                        <a className="l" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                          {whatsappUrl.replace(/^https?:\/\//, "")}
                        </a>
                        <a
                          className="ct-ib"
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open WhatsApp"
                        >
                          <ExternalLink className="i" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* Telegram */}
                <div className="ct-c">
                  <span className="ct-ic">
                    <Send className="i" />
                  </span>
                  <div className="ct-b">
                    <div className="ct-t">
                      <b>Telegram</b>
                    </div>
                    <p>Direct messaging and updates channel</p>
                    <div className="ct-v">
                      <a className="l" href={telegramUrl} target="_blank" rel="noopener noreferrer">
                        {telegramUrl.replace(/^https?:\/\//, "")}
                      </a>
                      <a
                        className="ct-ib"
                        href={telegramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open Telegram"
                      >
                        <ExternalLink className="i" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div className="ct-c">
                  <span className="ct-ic">
                    <Mail className="i" />
                  </span>
                  <div className="ct-b">
                    <div className="ct-t">
                      <b>Email address</b>
                    </div>
                    <p>Inquiries, sponsorships &amp; academic suggestions</p>
                    <div className="ct-v">
                      <a className="l" href={`mailto:${recipientEmail}`}>
                        {recipientEmail}
                      </a>
                      <button
                        type="button"
                        className={`ct-ib${copiedEmail ? " ok" : ""}`}
                        onClick={handleCopyEmail}
                        aria-label="Copy email"
                      >
                        {copiedEmail ? <Check className="i" /> : <Copy className="i" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Campus location */}
                <div className="ct-c">
                  <span className="ct-ic">
                    <Building2 className="i" />
                  </span>
                  <div className="ct-b">
                    <div className="ct-t">
                      <b>Campus location</b>
                    </div>
                    <p>Daffodil International University</p>
                  </div>
                </div>

                {/* Social communities */}
                <div className="ct-c" style={{ display: "block" }}>
                  <div className="ct-t" style={{ gap: "12px" }}>
                    <span style={{ color: "var(--mut)", display: "grid" }}>
                      <Share2 className="i" />
                    </span>
                    <b style={{ fontSize: "16px" }}>Social communities</b>
                  </div>
                  <div className="ct-so">
                    <a href={facebookUrl} target="_blank" rel="noopener noreferrer">
                      Facebook
                      <ExternalLink className="i" />
                    </a>
                    <a href={telegramUrl} target="_blank" rel="noopener noreferrer">
                      Telegram
                      <ExternalLink className="i" />
                    </a>
                  </div>
                </div>

                {/* Report a problem / bug */}
                <div className="ct-c">
                  <span className="ct-ic">
                    <Bug className="i" />
                  </span>
                  <div className="ct-b">
                    <div className="ct-t">
                      <b>Report a problem / bug</b>
                    </div>
                    <p>
                      Found a glitch, routine conflict, or layout issue? Select the affected page
                      and attach a screenshot.
                    </p>
                    <Link className="ct-lk" href="/bug">
                      Open bug reporter
                      <ArrowRight className="i" />
                    </Link>
                  </div>
                </div>

                {/* Meet the contributors */}
                <div className="ct-c">
                  <span className="ct-ic">
                    <Users className="i" />
                  </span>
                  <div className="ct-b">
                    <div className="ct-t">
                      <b>Meet the contributors</b>
                    </div>
                    <p>
                      DIUSync is created and maintained with dedication by students across
                      departments. Meet the people behind the platform.
                    </p>
                    <Link className="ct-lk" href="/contributors">
                      Meet the team
                      <ArrowRight className="i" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Contact Form */}
            <div className="ct-f" id="send" ref={sendSectionRef}>
              {!submitted ? (
                <div>
                  <div className="ct-fh">
                    <h2>Send a message</h2>
                    <span className="ct-lv">Live admin sync</span>
                  </div>
                  <p className="ct-fd">
                    Fill out the form below. You can also upload a screenshot of your routine or
                    issue.
                  </p>

                  <form onSubmit={handleSubmit} noValidate>
                    <div className="ct-g">
                      <div className="ct-q">
                        <label htmlFor="cfn">
                          Your full name <b>*</b>
                        </label>
                        <input
                          ref={nameInputRef}
                          className="ct-in"
                          id="cfn"
                          placeholder="e.g. John Doe"
                          autoComplete="name"
                          value={form.name}
                          aria-invalid={Boolean(errors.name)}
                          onChange={(e) => {
                            setForm({ ...form, name: e.target.value });
                            if (errors.name) setErrors({ ...errors, name: undefined });
                          }}
                        />
                        {errors.name && <p className="ct-er">{errors.name}</p>}
                      </div>

                      <div className="ct-q">
                        <label htmlFor="cfe">
                          Email address <span>(optional)</span>
                        </label>
                        <input
                          ref={emailInputRef}
                          className="ct-in"
                          id="cfe"
                          type="email"
                          placeholder="student@diu.edu.bd"
                          autoComplete="email"
                          value={form.email}
                          aria-invalid={Boolean(errors.email)}
                          onChange={(e) => {
                            setForm({ ...form, email: e.target.value });
                            if (errors.email) setErrors({ ...errors, email: undefined });
                          }}
                        />
                        {errors.email && <p className="ct-er">{errors.email}</p>}
                      </div>
                    </div>

                    <div className="ct-g">
                      <div className="ct-q">
                        <label htmlFor="cfp">
                          Phone / WhatsApp <span>(optional)</span>
                        </label>
                        <input
                          ref={phoneInputRef}
                          className="ct-in"
                          id="cfp"
                          type="tel"
                          placeholder="+880 1XXXXXXXXX"
                          autoComplete="tel"
                          value={form.phone}
                          aria-invalid={Boolean(errors.phone)}
                          onChange={(e) => {
                            setForm({ ...form, phone: e.target.value });
                            if (errors.phone) setErrors({ ...errors, phone: undefined });
                          }}
                        />
                        {errors.phone && <p className="ct-er">{errors.phone}</p>}
                      </div>

                      <div className="ct-q">
                        <label htmlFor="cfc">Inquiry category</label>
                        <div className="ct-sw">
                          <select
                            className="ct-sl"
                            id="cfc"
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                          >
                            {CATEGORIES.map(([cat]) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                          <ChevronDown />
                        </div>
                      </div>
                    </div>

                    <div className="ct-q">
                      <label htmlFor="cfs">Subject</label>
                      <input
                        className="ct-in"
                        id="cfs"
                        autoComplete="off"
                        placeholder={subjectPlaceholder}
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      />
                    </div>

                    <div className="ct-q">
                      <label htmlFor="cfm">
                        Your message <b>*</b>
                      </label>
                      <textarea
                        ref={messageInputRef}
                        className="ct-ta"
                        id="cfm"
                        maxLength={2000}
                        placeholder="Describe your inquiry, issue details, or thoughts…"
                        value={form.message}
                        aria-invalid={Boolean(errors.message)}
                        onChange={(e) => {
                          setForm({ ...form, message: e.target.value });
                          if (errors.message) setErrors({ ...errors, message: undefined });
                        }}
                      />
                      <div className="ct-cn">
                        {errors.message ? (
                          <span className="ct-er" style={{ marginTop: 0 }}>
                            {errors.message}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span style={{ marginLeft: "auto" }}>{form.message.length} / 2000</span>
                      </div>
                    </div>

                    <div className="ct-q">
                      <label>
                        Attach screenshot or image <span>(optional)</span>
                      </label>

                      {!selectedFile ? (
                        <div
                          className={`ct-dz${dragActive ? " on" : ""}`}
                          tabIndex={0}
                          role="button"
                          onClick={() => fileInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              fileInputRef.current?.click();
                            }
                          }}
                          onDragEnter={(e) => {
                            e.preventDefault();
                            setDragActive(true);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragActive(true);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            setDragActive(false);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragActive(false);
                            handleFileChange(e.dataTransfer.files?.[0] || null);
                          }}
                        >
                          <span className="ic">
                            <CloudUpload className="i" />
                          </span>
                          <b>Click or drag to attach a screenshot</b>
                          <small>PNG, JPG, or WebP up to 10MB</small>
                        </div>
                      ) : (
                        <div className="ct-fl">
                          {filePreview && <img src={filePreview} alt="" />}
                          <div>
                            <b>{selectedFile.name}</b>
                            <small>{formatFileSize(selectedFile.size)}</small>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleFileChange(null)}
                            aria-label="Remove attachment"
                          >
                            <X className="i" />
                          </button>
                        </div>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={(e) => {
                          handleFileChange(e.target.files?.[0] || null);
                          e.target.value = "";
                        }}
                      />
                      {errors.file && <p className="ct-er">{errors.file}</p>}
                    </div>

                    <button className="ct-sd" type="submit" disabled={submitting}>
                      <Send className="i" />
                      {submitting ? "Sending…" : "Send message"}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="ct-dn">
                  <div className="ck">
                    <Check className="i" />
                  </div>
                  <h2>Message sent</h2>
                  <p>
                    Thanks for reaching out. The team has your message and will get back to you
                    soon.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setTimeout(() => nameInputRef.current?.focus(), 50);
                    }}
                  >
                    Send another message
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter showVisitorStats={false} />
    </div>
  );
}
