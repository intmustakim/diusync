"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { useTrackVisit } from "@/lib/analytics";
import { dbWrite, useMenuSections, useSiteConfig } from "@/lib/db";
import { uploadImageSafe } from "@/lib/image-upload";
import { SearchableDropdown, DropdownOption } from "@/components/ui/SearchableDropdown";
import { toast } from "sonner";
import { Crop as CropIcon } from "lucide-react";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";
import "./bug.css";

const PROBLEM_TYPES = ["Bug", "Routine conflict", "Layout glitch", "Other"];

const DEFAULT_PAGES = [
  "Dashboard",
  "Class routine",
  "Faculty routine",
  "Exam routine",
  "Academic hub",
  "Question bank",
  "Rooms and empty classrooms",
  "Custom routine maker",
  "Routine matcher",
  "Faculty directory",
  "Blood donor network",
  "CR information",
  "Campus transport",
  "Notice board",
  "Notes",
  "Login or account",
  "Other",
];

interface AttachedImage {
  file: File;
  previewUrl: string;
}

function formatFileSize(bytes: number): string {
  if (bytes > 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }
  return Math.round(bytes / 1024) + " KB";
}

export default function BugReportPage() {
  useTrackVisit();
  const { config } = useSiteConfig();
  const { menuSections } = useMenuSections();

  const [pageWithIssue, setPageWithIssue] = useState("");
  const [customPageName, setCustomPageName] = useState("");
  const [problemType, setProblemType] = useState("Bug");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");

  const [attachedFiles, setAttachedFiles] = useState<AttachedImage[]>([]);
  const [fileError, setFileError] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [cropFileIndex, setCropFileIndex] = useState<number | null>(null);

  const [errors, setErrors] = useState<{ pg?: boolean; ds?: boolean; em?: boolean }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Build searchable page options
  const [pageOptions, setPageOptions] = useState<DropdownOption[]>(() =>
    DEFAULT_PAGES.map((p) => ({ value: p, label: p }))
  );

  useEffect(() => {
    const pagesSet = new Set<string>(DEFAULT_PAGES);
    const extraPages: string[] = [];
    if (menuSections && menuSections.length > 0) {
      for (const section of menuSections) {
        if (section.links) {
          for (const link of section.links) {
            if (
              link.title &&
              !link.url.startsWith("http") &&
              !pagesSet.has(link.title)
            ) {
              extraPages.push(link.title);
            }
          }
        }
      }
    }

    if (config?.footer?.sections) {
      for (const section of config.footer.sections) {
        if (section.links) {
          for (const link of section.links) {
            if (
              link.label &&
              !link.url.startsWith("http") &&
              !pagesSet.has(link.label) &&
              !extraPages.includes(link.label)
            ) {
              extraPages.push(link.label);
            }
          }
        }
      }
    }

    extraPages.sort((a, b) => a.localeCompare(b));

    const finalPages = [
      ...DEFAULT_PAGES.filter((p) => p !== "Other"),
      ...extraPages.filter((p) => p !== "Other"),
      "Other",
    ];

    setPageOptions(finalPages.map((p) => ({ value: p, label: p })));
  }, [menuSections, config]);

  // Support paste from clipboard
  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const file = items[i].getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length > 0) {
        handleAddFiles(files);
      }
    }

    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [attachedFiles]);

  const handleAddFiles = (fileList: FileList | File[]) => {
    let msg = "";
    const validFiles: AttachedImage[] = [...attachedFiles];

    Array.from(fileList).forEach((f) => {
      if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) {
        msg = "Only PNG, JPG or WebP images are allowed.";
      } else if (f.size > 10 * 1024 * 1024) {
        msg = `${f.name} is larger than 10 MB.`;
      } else if (validFiles.length >= 3) {
        msg = "You can attach up to 3 images.";
      } else {
        validFiles.push({
          file: f,
          previewUrl: URL.createObjectURL(f),
        });
      }
    });

    setFileError(msg);
    setAttachedFiles(validFiles);
  };

  const handleRemoveFile = (index: number) => {
    setAttachedFiles((prev) => {
      const next = [...prev];
      URL.revokeObjectURL(next[index].previewUrl);
      next.splice(index, 1);
      return next;
    });
    setFileError("");
  };

  const handleStartCrop = (index: number) => {
    setCropFileIndex(index);
    setCropperOpen(true);
  };

  const handleCropComplete = (croppedFile: File, previewUrl: string) => {
    if (cropFileIndex === null) return;
    setAttachedFiles((prev) => {
      const next = [...prev];
      URL.revokeObjectURL(next[cropFileIndex].previewUrl);
      next[cropFileIndex] = {
        file: croppedFile,
        previewUrl,
      };
      return next;
    });
    toast.success("Screenshot cropped in 1:1 ratio!");
    setCropFileIndex(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const pgBad = !pageWithIssue;
    const dsBad = !description.trim();
    const emBad = email.trim() !== "" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());

    setErrors({ pg: pgBad, ds: dsBad, em: !!emBad });

    if (pgBad || dsBad || emBad) {
      return;
    }

    setSubmitting(true);

    try {
      // 1. Upload any attached images to ImgBB
      const uploadedUrls: string[] = [];
      for (const item of attachedFiles) {
        try {
          const res = await uploadImageSafe(item.file);
          if (res.success && res.url) {
            uploadedUrls.push(res.url);
          }
        } catch (uploadErr) {
          console.warn("Failed to upload image file:", uploadErr);
        }
      }

      const resolvedPage =
        pageWithIssue === "Other"
          ? customPageName.trim() || "Unspecified / Custom Page"
          : pageWithIssue;

      // 2. Save directly to contactMessages in Firebase Realtime Database
      await dbWrite.saveContactMessage({
        name: name.trim() || "Student / Community User",
        email: email.trim() || "",
        category: "bug",
        subject: `[${problemType}] ${resolvedPage}`,
        message: `Affected Page: ${resolvedPage}\nProblem Type: ${problemType}\n\nDescription:\n${description.trim()}${
          uploadedUrls.length > 0 ? `\n\nScreenshots:\n${uploadedUrls.join("\n")}` : ""
        }`,
        imageUrl: uploadedUrls[0] || undefined,
      });

      setSubmitted(true);
      toast.success("Bug report submitted successfully! Thank you for your feedback.");
    } catch (err) {
      console.error(err);
      toast.error("Could not send the report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    // Revoke any created URLs
    attachedFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setAttachedFiles([]);
    setPageWithIssue("");
    setCustomPageName("");
    setProblemType("Bug");
    setName("");
    setEmail("");
    setDescription("");
    setFileError("");
    setErrors({});
    setSubmitted(false);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* SVG Definitions Hubuhu matching design-reference/report-problem.html */}
      <svg width="0" height="0" style={{ position: "absolute", display: "none" }}>
        <defs>
          <symbol id="bug" viewBox="0 0 24 24">
            <path d="m8 2 1.9 1.9M14.1 3.9 16 2M9 7.1v-1a3 3 0 1 1 6 0v1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6zM12 20v-9M6.5 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M21 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4" />
          </symbol>
          <symbol id="upl" viewBox="0 0 24 24">
            <path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2M12 12v9M16 16l-4-4-4 4" />
          </symbol>
          <symbol id="snd" viewBox="0 0 24 24">
            <path d="m22 2-7 20-4-9-9-4zM22 2 11 13" />
          </symbol>
          <symbol id="chk" viewBox="0 0 24 24">
            <path d="M20 6 9 17l-5-5" />
          </symbol>
          <symbol id="x" viewBox="0 0 24 24">
            <path d="M6 6l12 12M18 6 6 18" />
          </symbol>
        </defs>
      </svg>

      <main id="top" className="bug-page flex-1 w-full pb-16">
        <div className="w">
          {/* Hero Header */}
          <div className="rh report-header">
            <span className="pill">
              <svg className="i">
                <use href="#bug" />
              </svg>
              Problem reporter
            </span>
            <h1>Report a bug or issue</h1>
            <p>
              Found a problem, routine conflict, or layout glitch? Tell us what happened and we will look into it.
            </p>
          </div>

          {/* 2-Column Layout */}
          <div className="lay2">
            <section className="fc" aria-labelledby="ft">
              {!submitted ? (
                <form id="f" noValidate onSubmit={handleSubmit}>
                  <h2 id="ft">Issue details</h2>
                  <p className="rsub">
                    Choose the affected page, describe what happened, and attach a screenshot if you can.
                  </p>

                  {/* 1. Page with an issue (Questionbank Searchable Dropdown) */}
                  <div className="rg">
                    <SearchableDropdown
                      id="pg"
                      label="Page with an issue"
                      required
                      value={pageWithIssue}
                      onChange={(val) => {
                        setPageWithIssue(val);
                        setErrors((prev) => ({ ...prev, pg: false }));
                      }}
                      options={pageOptions}
                      placeholder="Select a page"
                      searchPlaceholder="Search pages..."
                      error={errors.pg ? "Choose the page where it happened." : undefined}
                    />

                    {pageWithIssue === "Other" && (
                      <div className="mt-2.5">
                        <input
                          type="text"
                          value={customPageName}
                          onChange={(e) => setCustomPageName(e.target.value)}
                          placeholder="Enter page name or URL (e.g. /custom-page)..."
                          className="in"
                        />
                      </div>
                    )}
                  </div>

                  {/* 2. What kind of problem? */}
                  <div className="rg">
                    <span className="lb" id="tl">
                      What kind of problem?
                    </span>
                    <div className="ty" id="ty" role="radiogroup" aria-labelledby="tl">
                      {PROBLEM_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          role="radio"
                          aria-checked={problemType === type}
                          onClick={() => setProblemType(type)}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 3. Name & Email (Two Column) */}
                  <div className="two">
                    <div className="rg">
                      <label htmlFor="nm">
                        Your name <span>optional</span>
                      </label>
                      <input
                        className="in"
                        id="nm"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. John Doe"
                        autoComplete="name"
                      />
                    </div>
                    <div className="rg">
                      <label htmlFor="em">
                        Contact email <span>optional</span>
                      </label>
                      <input
                        className="in"
                        id="em"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setErrors((prev) => ({ ...prev, em: false }));
                        }}
                        placeholder="student@diu.edu.bd"
                        autoComplete="email"
                        aria-invalid={errors.em}
                      />
                      {errors.em && (
                        <p className="er" id="e-em">
                          Enter a valid email or leave it empty.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 4. Bug Description */}
                  <div className="rg">
                    <label htmlFor="ds">
                      Bug description <b>*</b>
                    </label>
                    <textarea
                      className="in"
                      id="ds"
                      maxLength={1000}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        setErrors((prev) => ({ ...prev, ds: false }));
                      }}
                      placeholder="What did you expect to happen, and what happened instead?"
                      aria-invalid={errors.ds}
                    />
                    <div className="fm">
                      {errors.ds && (
                        <p className="er" id="e-ds">
                          Please describe the problem.
                        </p>
                      )}
                      <small id="ct">{description.length} / 1000</small>
                    </div>
                  </div>

                  {/* 5. Screenshot Dropzone */}
                  <div className="rg">
                    <span className="lb">
                      Screenshot{" "}
                      <span
                        style={{
                          fontWeight: 500,
                          color: "var(--mut)",
                          fontSize: "13px",
                          marginLeft: "6px",
                        }}
                      >
                        optional
                      </span>
                    </span>
                    <div
                      className={`dz ${isDragOver ? "on" : ""}`}
                      id="dz"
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
                      onDragEnter={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                        if (e.dataTransfer.files) handleAddFiles(e.dataTransfer.files);
                      }}
                    >
                      <span className="ib">
                        <svg className="i">
                          <use href="#upl" />
                        </svg>
                      </span>
                      <b>Click, drag or paste a screenshot</b>
                      <small>PNG, JPG or WebP, up to 10 MB each, max 3 files</small>
                    </div>

                    <input
                      type="file"
                      id="fi"
                      ref={fileInputRef}
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      hidden
                      onChange={(e) => {
                        if (e.target.files) handleAddFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />

                    {attachedFiles.length > 0 && (
                      <ul className="th" id="thl">
                        {attachedFiles.map((item, idx) => (
                          <li key={idx}>
                            <img alt="" src={item.previewUrl} />
                            <div>
                              <b>{item.file.name}</b>
                              <small>{formatFileSize(item.file.size)}</small>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                              <button
                                type="button"
                                className="btn ic"
                                aria-label="Crop in 1:1 ratio"
                                title="Crop in 1:1 ratio"
                                onClick={() => handleStartCrop(idx)}
                              >
                                <CropIcon style={{ width: "16px", height: "16px", color: "var(--ok)" }} />
                              </button>
                              <button
                                type="button"
                                className="btn ic"
                                aria-label="Remove file"
                                onClick={() => handleRemoveFile(idx)}
                              >
                                <svg className="i">
                                  <use href="#x" />
                                </svg>
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}

                    {fileError && (
                      <p className="er" id="e-fi">
                        {fileError}
                      </p>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    className="btn p sb"
                    id="sb"
                    type="submit"
                    disabled={submitting}
                  >
                    <svg className="i">
                      <use href="#snd" />
                    </svg>
                    {submitting ? "Sending…" : "Submit report"}
                  </button>
                </form>
              ) : (
                <div className="done" id="ok">
                  <div className="ck">
                    <svg className="i">
                      <use href="#chk" />
                    </svg>
                  </div>
                  <h2>Report sent</h2>
                  <p>Thanks for helping improve DIU Sync. We read every report.</p>
                  <button
                    type="button"
                    className="btn"
                    id="again"
                    onClick={handleReset}
                  >
                    Report another problem
                  </button>
                </div>
              )}
            </section>

            {/* Aside / Sidebar Cards Hubuhu from report-problem.html */}
            <aside className="sd2">
              <section className="fc">
                <h3>Writing a useful report</h3>
                <ol className="tp">
                  <li>
                    <span className="n">1</span>
                    <div>
                      <b>Say where it happened</b>
                      <span>The page, and what you tapped or typed just before.</span>
                    </div>
                  </li>
                  <li>
                    <span className="n">2</span>
                    <div>
                      <b>Say what you expected</b>
                      <span>Compare it with what actually happened.</span>
                    </div>
                  </li>
                  <li>
                    <span className="n">3</span>
                    <div>
                      <b>Add a screenshot</b>
                      <span>Layout problems are fastest to fix when we can see them.</span>
                    </div>
                  </li>
                </ol>
              </section>

              <section className="fc">
                <h3>Prefer to talk?</h3>
                <div className="ct2">
                  <a href="mailto:contact@diusync.com">
                    Email us<small>contact@diusync.com</small>
                  </a>
                  <a href="https://t.me/diusync" target="_blank" rel="noopener noreferrer">
                    Telegram community<small>Fast replies</small>
                  </a>
                  <Link href="/feedback">
                    Support &amp; feedback<small>Ideas, questions</small>
                  </Link>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>

      <SiteFooter showVisitorStats={true} />

      {/* 1:1 Image Cropper Modal */}
      <ImageCropperModal
        isOpen={cropperOpen}
        onClose={() => {
          setCropperOpen(false);
          setCropFileIndex(null);
        }}
        imageFile={cropFileIndex !== null ? attachedFiles[cropFileIndex]?.file : null}
        onCropComplete={handleCropComplete}
        circularMaskDefault={false}
        title="Crop Bug Screenshot (1:1 Ratio)"
      />
    </div>
  );
}
