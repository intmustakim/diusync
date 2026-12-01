"use client";

import React, { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { dbWrite, useSiteConfig } from "@/lib/db";
import { DEFAULT_PROMOTION_PACKAGES } from "@/lib/defaults";
import { uploadImageSafe } from "@/lib/image-upload";
import { normalizeMediaUrl } from "@/lib/utils";
import "./promotion.css";

type IconName =
  | "mg8"
  | "arr"
  | "users"
  | "eye"
  | "trend"
  | "clock"
  | "target"
  | "star"
  | "click"
  | "laptop"
  | "cap"
  | "bld"
  | "ck8"
  | "tag"
  | "refresh"
  | "image"
  | "file"
  | "shd"
  | "wa8"
  | "ml8"
  | "help"
  | "pl8"
  | "x8"
  | "chev"
  | "upload";

function PromoIcon({ name }: { name: IconName }) {
  switch (name) {
    case "mg8":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m3 11 18-5v12L3 14zM11.6 16.8a3 3 0 1 1-5.8-1.6" />
        </svg>
      );
    case "arr":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case "users":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2 21a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" />
        </svg>
      );
    case "eye":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "trend":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m3 17 6-6 4 4 8-8M15 7h6v6" />
        </svg>
      );
    case "clock":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "target":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
      );
    case "star":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />
        </svg>
      );
    case "click":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 9 5 12 1.8-5.2L21 14zM7.2 2.2 8 5.1M5.1 8l-2.9-.8M14 4.1 12 6M6 12l-1.9 2" />
        </svg>
      );
    case "laptop":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5h16v11H4zM2 19h20" />
        </svg>
      );
    case "cap":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5" />
        </svg>
      );
    case "bld":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="2" width="16" height="20" rx="1" />
          <path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M9 22v-4h6v4" />
        </svg>
      );
    case "ck8":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
    case "tag":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8zM7 7h.01" />
        </svg>
      );
    case "refresh":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" />
        </svg>
      );
    case "image":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      );
    case "file":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h6" />
        </svg>
      );
    case "shd":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
        </svg>
      );
    case "wa8":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.7-5.2A8.5 8.5 0 1 1 21 11.5z" />
        </svg>
      );
    case "ml8":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-10 6L2 7" />
        </svg>
      );
    case "help":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
        </svg>
      );
    case "pl8":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "x8":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      );
    case "chev":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "upload":
      return (
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 16V4M7 9l5-5 5 5M20 16v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4" />
        </svg>
      );
  }
}

const FAQ_ITEMS = [
  {
    q: "Who is eligible to promote on DIUSync?",
    a: "Any business, startup, campus club, coaching academy, hostel, cafe, or tech brand offering products, services, or discounts relevant to DIU students and staff can promote with us. Content must adhere to university guidelines.",
  },
  {
    q: "How fast will my banner go live after submitting the form?",
    a: "Our team contacts you within 12–24 hours. Your banner goes live as soon as the admin approves the agreed campaign.",
  },
  {
    q: "Can I update my banner image or link during the campaign?",
    a: "Message the maintainer desk on WhatsApp and we will help you update the image or link while your campaign is running.",
  },
  {
    q: "What payment methods are supported?",
    a: "Our team shares the available payment options on WhatsApp once your campaign details are approved.",
  },
  {
    q: "Do you offer custom packages for semester-long or year-round partnerships?",
    a: "Yes. Contact the maintainer desk for custom semester contracts or multi-club festival sponsorships.",
  },
];

export default function PromotionPage() {
  useTrackVisit();
  const { config } = useSiteConfig();

  const packages = useMemo(() => {
    if (config?.promotion?.packages && config.promotion.packages.length > 0) {
      return config.promotion.packages;
    }
    return DEFAULT_PROMOTION_PACKAGES;
  }, [config?.promotion?.packages]);

  // FAQ state (first item open by default matching diu-sync-promotion.html)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Modal & Form state
  const [modalOpen, setModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [brandName, setBrandName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [email, setEmail] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [bannerDims, setBannerDims] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [bannerError, setBannerError] = useState("");
  const [message, setMessage] = useState("");

  const [errors, setErrors] = useState<{
    fb?: boolean;
    fp?: boolean;
    fe?: boolean;
  }>({});

  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  const brandInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const doneCloseRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const reachRef = useRef<HTMLElement>(null);
  const viewsRef = useRef<HTMLElement>(null);

  // Ensure default package selection stays valid when packages resolve
  useEffect(() => {
    if (!selectedPackageId && packages.length > 0) {
      setSelectedPackageId(packages[0].id);
    }
  }, [packages, selectedPackageId]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    setTimeout(() => {
      setToastOn(false);
    }, 2800);
  }, []);

  const openModal = useCallback(
    (pkgId?: string) => {
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
      setSubmitted(false);
      setErrors({});
      setBannerError("");
      if (pkgId) {
        setSelectedPackageId(pkgId);
      } else if (!selectedPackageId && packages.length > 0) {
        setSelectedPackageId(packages[0].id);
      }
      setModalOpen(true);
      setTimeout(() => {
        brandInputRef.current?.focus();
      }, 120);
    },
    [packages, selectedPackageId]
  );

  const handleBannerFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (!file) return;

    setBannerError("");

    if (!file.type.startsWith("image/")) {
      const msg = "Please select a PNG, JPG, or WEBP image.";
      setBannerError(msg);
      showToast(msg);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      const msg = "Image file must be under 10MB.";
      setBannerError(msg);
      showToast(msg);
      return;
    }

    const dims = await new Promise<{ w: number; h: number } | null>((resolve) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ w: img.naturalWidth, h: img.naturalHeight });
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(null);
      };
      img.src = objUrl;
    });

    if (!dims) {
      const msg = "Could not read image dimensions.";
      setBannerError(msg);
      showToast(msg);
      return;
    }

    if (dims.w > 1200 || dims.h > 450) {
      const msg = `Max allowed size is 1200 × 450 px (yours: ${dims.w} × ${dims.h} px).`;
      setBannerError(msg);
      showToast("Banner exceeds 1200 × 450 px limit.");
      return;
    }

    setUploadingImage(true);
    try {
      const res = await uploadImageSafe(file);
      if (res.success && res.url) {
        setBannerImageUrl(res.url);
        setBannerDims(`${dims.w}×${dims.h}px`);
        setBannerError("");
        showToast("Banner uploaded!");
      } else {
        const msg = res.error || "Failed to upload banner image.";
        setBannerError(msg);
        showToast(msg);
      }
    } catch {
      const msg = "Network error while uploading image.";
      setBannerError(msg);
      showToast(msg);
    } finally {
      setUploadingImage(false);
    }
  };

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setTimeout(() => {
      lastFocusedRef.current?.focus?.();
    }, 50);
  }, []);

  // Escape key handler for modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modalOpen) {
        closeModal();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, closeModal]);

  // Scroll reveal + stat count-up matching diu-sync-promotion.html
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const revealEls = Array.from(root.querySelectorAll(".pr-rv"));
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      revealEls.forEach((el) => el.classList.add("in"));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealEls.forEach((el) => io.observe(el));

      const countEl = (el: HTMLElement | null, target: number, suffix: string) => {
        if (!el) return;
        if (reducedMotion) {
          el.textContent = target.toLocaleString("en-US") + suffix;
          return;
        }
        let t0: number | null = null;
        const step = (t: number) => {
          t0 = t0 || t;
          const p = Math.min(1, (t - t0) / 1100);
          el.textContent =
            Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString(
              "en-US"
            ) + (p >= 1 ? suffix : "");
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      };

      const statsEl = statsRef.current;
      let so: IntersectionObserver | undefined;
      if (statsEl) {
        so = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                countEl(reachRef.current, 25000, "+");
                countEl(viewsRef.current, 150000, "+");
                so?.disconnect();
              }
            });
          },
          { threshold: 0.4 }
        );
        so.observe(statsEl);
      }

      return () => {
        io.disconnect();
        so?.disconnect();
      };
    }
  }, [packages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const b = brandName.trim();
    const p = phone.trim();
    const em = email.trim();

    const digits = p
      .split("")
      .filter((c) => c >= "0" && c <= "9").length;

    const fbInvalid = !b;
    const fpInvalid = digits < 10 || digits > 14;
    const feInvalid = Boolean(
      em && !(em.indexOf("@") > 0 && em.split("@")[1]?.indexOf(".") > 0)
    );

    const nextErrors = {
      fb: fbInvalid,
      fp: fpInvalid,
      fe: feInvalid,
    };
    setErrors(nextErrors);

    if (fbInvalid) {
      brandInputRef.current?.focus();
      return;
    }
    if (fpInvalid) {
      phoneInputRef.current?.focus();
      return;
    }
    if (feInvalid) {
      emailInputRef.current?.focus();
      return;
    }

    const pkg =
      packages.find((item) => item.id === selectedPackageId) || packages[0];

    setSubmitting(true);
    try {
      await dbWrite.savePromotionRequest({
        brandName: b,
        contactName: b,
        phone: p,
        email: em,
        bannerImageUrl: bannerImageUrl.trim() || undefined,
        packageId: pkg?.id || selectedPackageId,
        packageName: pkg?.name || selectedPackageId,
        packagePrice: pkg?.price || "",
        packageDuration: pkg?.duration || "",
        notes: message.trim() || undefined,
      });

      setSubmitted(true);
      setBrandName("");
      setPhone("");
      setEmail("");
      setBannerImageUrl("");
      setBannerDims("");
      setBannerError("");
      setMessage("");
      setErrors({});
      setTimeout(() => {
        doneCloseRef.current?.focus();
      }, 50);
    } catch {
      showToast("Could not send. Please try again or use WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  const rawWhatsapp =
    config?.promotion?.contactWhatsapp || config?.contact?.whatsapp || "";
  const cleanWhatsapp = rawWhatsapp.replace(/[^0-9]/g, "");
  const whatsappHref = cleanWhatsapp
    ? `https://wa.me/${cleanWhatsapp}`
    : "https://wa.me/";
  const contactEmail =
    config?.promotion?.contactEmail ||
    config?.contact?.email ||
    "diusync@gmail.com";

  return (
    <div
      ref={pageRef}
      className="promotion-page min-h-screen w-full flex flex-col"
    >
      <main id="top" className="flex-1 w-full">
        <div className="w">
          {/* HERO */}
          <div className="pr-h">
            <span className="pr-ey">
              <PromoIcon name="mg8" />
              Promotion &amp; brand sponsorship
            </span>
            <h1>
              Promote your brand &amp; <em>reach thousands of</em>{" "}
              <mark>DIU students.</mark>
            </h1>
            <p className="pr-ld">
              High-impact banner campaigns and campus brand partnerships designed
              to connect you directly with students and faculty.
            </p>
            <div className="pr-cta">
              <button
                type="button"
                className="pr-b p"
                onClick={() => openModal()}
              >
                Want to get promoted?
                <PromoIcon name="arr" />
              </button>
              <a className="pr-b" href="#pkg">
                Explore packages
              </a>
            </div>
          </div>

          {/* STATS */}
          <div className="pr-st" id="st" ref={statsRef}>
            <div>
              <small>
                <PromoIcon name="users" />
                Campus reach
              </small>
              <b ref={reachRef}>0</b>
              <span>Active DIU students</span>
            </div>
            <div>
              <small>
                <PromoIcon name="eye" />
                Monthly views
              </small>
              <b ref={viewsRef}>0</b>
              <span>Routine searches</span>
            </div>
            <div>
              <small>
                <PromoIcon name="trend" />
                Prime placement
              </small>
              <b>Top banner</b>
              <span>Homepage top visibility</span>
            </div>
            <div>
              <small>
                <PromoIcon name="clock" />
                Fast launch
              </small>
              <b>&lt; 24 hours</b>
              <span>Review &amp; go-live</span>
            </div>
          </div>

          {/* WHY BRANDS & CLUBS CHOOSE DIUSYNC */}
          <div className="pr-sec pr-sh">
            <span className="pr-ey">
              <PromoIcon name="trend" />
              Unmatched campus impact
            </span>
            <h2>Why brands &amp; clubs choose DIUSync</h2>
            <p>
              DIUSync is the everyday routine companion for students across
              every department. Here is why partnering with us delivers
              unmatched results.
            </p>
            <div className="pr-g4 f4">
              <div
                className="pr-f pr-rv"
                style={{ "--k": "#2563eb" } as React.CSSProperties}
              >
                <span className="ic">
                  <PromoIcon name="clock" />
                </span>
                <h3>Daily habit usage</h3>
                <p>
                  Students check their class routine 3 to 5 times a day. Your
                  campaign is seen repeatedly during class gaps, transit, and
                  before exams.
                </p>
              </div>
              <div
                className="pr-f pr-rv"
                style={{ "--k": "#16a34a" } as React.CSSProperties}
              >
                <span className="ic">
                  <PromoIcon name="target" />
                </span>
                <h3>Zero wasted budget</h3>
                <p>
                  100% of our audience are active university students, faculty
                  members, and campus residents. Every single impression is
                  relevant.
                </p>
              </div>
              <div
                className="pr-f pr-rv"
                style={{ "--k": "#d97706" } as React.CSSProperties}
              >
                <span className="ic">
                  <PromoIcon name="star" />
                </span>
                <h3>Exclusive spotlight</h3>
                <p>
                  We don’t flood users with dozens of tiny ads. Only one premier
                  verified banner is featured at a time to maximize attention
                  and trust.
                </p>
              </div>
              <div
                className="pr-f pr-rv"
                style={{ "--k": "#7c3aed" } as React.CSSProperties}
              >
                <span className="ic">
                  <PromoIcon name="click" />
                </span>
                <h3>Direct click action</h3>
                <p>
                  Seamless one-click redirection to your WhatsApp chat, Facebook
                  page, store URL, or special student registration landing page.
                </p>
              </div>
            </div>
          </div>

          {/* TARGET DEMOGRAPHICS */}
          <div className="pr-sec pr-sh">
            <span className="pr-ey">
              <PromoIcon name="target" />
              Target demographics
            </span>
            <h2>Connect with the right students</h2>
            <p>
              Whatever your business or club offers, DIUSync gives you direct
              access to highly interested student segments.
            </p>
            <div className="pr-g4 f3">
              <div
                className="pr-f pr-d pr-rv"
                style={{ "--k": "#2563eb", minHeight: 0 } as React.CSSProperties}
              >
                <span className="ic">
                  <PromoIcon name="laptop" />
                </span>
                <h3>Tech, CSE &amp; software</h3>
                <p className="sub">
                  High disposable interest in tech gear &amp; learning
                </p>
                <ul>
                  <li>
                    <PromoIcon name="ck8" />
                    Coding bootcamps &amp; certification courses
                  </li>
                  <li>
                    <PromoIcon name="ck8" />
                    Laptops, keyboards, gadgets &amp; accessories
                  </li>
                  <li>
                    <PromoIcon name="ck8" />
                    Internship hiring, hackathons &amp; tech events
                  </li>
                </ul>
              </div>
              <div
                className="pr-f pr-d pr-rv"
                style={{ "--k": "#d97706", minHeight: 0 } as React.CSSProperties}
              >
                <span className="ic">
                  <PromoIcon name="cap" />
                </span>
                <h3>BBA, law &amp; humanities</h3>
                <p className="sub">Active consumer &amp; student community</p>
                <ul>
                  <li>
                    <PromoIcon name="ck8" />
                    IELTS, GRE &amp; Spoken English academies
                  </li>
                  <li>
                    <PromoIcon name="ck8" />
                    Apparel, fashion, eyewear &amp; youth brands
                  </li>
                  <li>
                    <PromoIcon name="ck8" />
                    Student leadership &amp; university festival tickets
                  </li>
                </ul>
              </div>
              <div
                className="pr-f pr-d pr-rv"
                style={{ "--k": "#16a34a", minHeight: 0 } as React.CSSProperties}
              >
                <span className="ic">
                  <PromoIcon name="bld" />
                </span>
                <h3>Hostels, food &amp; local services</h3>
                <p className="sub">Ashulia &amp; Daffodil Smart City radius</p>
                <ul>
                  <li>
                    <PromoIcon name="ck8" />
                    Student hostels, bachelor flats &amp; mess
                  </li>
                  <li>
                    <PromoIcon name="ck8" />
                    Cafes, restaurants, food delivery &amp; snacks
                  </li>
                  <li>
                    <PromoIcon name="ck8" />
                    Transport, shuttle services &amp; print stationery
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* TRANSPARENT PRICING */}
          <div className="pr-sec pr-sh" id="pkg">
            <span className="pr-ey">
              <PromoIcon name="tag" />
              Transparent pricing
            </span>
            <h2>Select your promotion package</h2>
            <p>
              Choose the package that fits your campaign schedule. Every package
              includes direct referral buttons, responsive mobile rendering, and
              fast approval.
            </p>
            <div className="pr-pk">
              {packages.map((pkg, idx) => {
                const isHot = pkg.popular ?? idx === 1;
                const tagLabel =
                  pkg.badge ||
                  (idx === 0
                    ? "Event friendly"
                    : idx === 1
                      ? "Most popular"
                      : "Maximum reach");
                const priceClean = (pkg.price || "").replace(/^৳\s*/, "৳");
                const rawDur = pkg.duration || "";
                const durationClean = rawDur.startsWith("/")
                  ? rawDur
                  : `/ ${rawDur.toLowerCase()}`;

                return (
                  <div
                    key={pkg.id || idx}
                    className={`pr-p pr-rv${isHot ? " hot" : ""}`}
                  >
                    <span className="pr-tg">{tagLabel}</span>
                    <h3>{pkg.name}</h3>
                    <p className="ds">
                      {pkg.tagline ||
                        (idx === 0
                          ? "Ideal for student ventures, club events & quick campus announcements"
                          : idx === 1
                            ? "Our most popular package for hostels, coaching, tech brands & campus businesses"
                            : "Long-term partnership with prime placement throughout mid-term or finals")}
                    </p>
                    <div className="pr-pr">
                      <b>{priceClean}</b>
                      <span>{durationClean}</span>
                    </div>
                    <ul>
                      {(pkg.features || []).map((feat, fIdx) => (
                        <li key={fIdx}>
                          <PromoIcon name="ck8" />
                          {feat}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="pr-b"
                      onClick={() => openModal(pkg.id)}
                    >
                      Choose {pkg.name}
                      <PromoIcon name="arr" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* HOW THE PARTNERSHIP WORKS */}
          <div className="pr-sec pr-sh">
            <span className="pr-ey">
              <PromoIcon name="refresh" />
              Simple workflow
            </span>
            <h2>How the partnership works</h2>
            <p>
              From your initial proposal to live homepage visibility in 4
              transparent steps.
            </p>
            <div className="pr-sp">
              <div className="pr-s pr-rv">
                <b>01</b>
                <h3>Select &amp; apply</h3>
                <p>
                  Choose your desired package, fill in your brand details and
                  phone number in our quick 1-minute form below.
                </p>
              </div>
              <div className="pr-s pr-rv">
                <b>02</b>
                <h3>Direct contact</h3>
                <p>
                  Our team reaches out to you within 12–24 hours via WhatsApp or
                  Phone to verify banner design and details.
                </p>
              </div>
              <div className="pr-s pr-rv">
                <b>03</b>
                <h3>Admin approval</h3>
                <p>
                  Once confirmed, the admin approves your campaign and
                  immediately launches your banner live on DIUSync.
                </p>
              </div>
              <div className="pr-s pr-rv">
                <b>04</b>
                <h3>Student leads</h3>
                <p>
                  Enjoy continuous impressions and direct visitor traffic to
                  your website, social page, or WhatsApp.
                </p>
              </div>
            </div>

            <div className="pr-gd">
              <div className="pr-gc pr-rv">
                <span className="pr-ey">
                  <PromoIcon name="image" />
                  Banner specifications
                </span>
                <h3>Creative guidelines for maximum clicks</h3>
                <p>
                  To ensure your banner looks sharp on mobile screens and
                  high-resolution Retina laptops, follow these specifications:
                </p>
                <dl>
                  <div>
                    <dt>Dimensions</dt>
                    <dd>1200 &times; 450 px (or 16:9 ratio landscape)</dd>
                  </div>
                  <div>
                    <dt>Formats</dt>
                    <dd>High-res PNG, JPG, or WEBP (under 10MB)</dd>
                  </div>
                  <div>
                    <dt>Pro tip</dt>
                    <dd>
                      Add a student discount or promo code (e.g., &ldquo;DIUYS&rdquo;)
                      for 3x higher click-through.
                    </dd>
                  </div>
                </dl>
                <div className="pr-bn">
                  <i />
                  <span>1200 &times; 450 px</span>
                </div>
              </div>
              <div className="pr-gc pr-rv">
                <span className="pr-ey">
                  <PromoIcon name="file" />
                  Design help
                </span>
                <h3>Need banner design assistance?</h3>
                <p>
                  Don&rsquo;t have a banner ready yet? Don&rsquo;t worry! You
                  can submit the request now with your brand name, and our team
                  will help you format it during our WhatsApp consultation.
                </p>
              </div>
            </div>
          </div>

          {/* TRUST & COMMUNITY STANDARDS */}
          <div className="pr-sec pr-sh">
            <span className="pr-ey">
              <PromoIcon name="shd" />
              Trust &amp; community standards
            </span>
            <h2>Promotion policies &amp; integrity standards</h2>
            <p>
              We maintain high trust across the DIU campus. Every promotion is
              reviewed by our admin team to ensure genuine student value, safety,
              and community transparency.
            </p>
            <div className="pr-pg">
              <div className="pr-pl pr-rv">
                <small>Value first</small>
                <h3>Genuine student relevance</h3>
                <p>
                  All campaigns must provide authentic value, student discounts,
                  or campus-relevant services that genuinely benefit DIU
                  students and faculty.
                </p>
              </div>
              <div className="pr-pl pr-rv">
                <small>Zero spam</small>
                <h3>Strict safety &amp; ethics</h3>
                <p>
                  Misleading, illegal, political, gambling, or adult promotional
                  content is strictly prohibited. We protect our student
                  community with zero tolerance.
                </p>
              </div>
              <div className="pr-pl pr-rv">
                <small>Transparent</small>
                <h3>Clear community labeling</h3>
                <p>
                  Every live homepage campaign clearly features a ‘Sponsored’ or
                  ‘Campus Partner’ badge to preserve editorial integrity and
                  student trust.
                </p>
              </div>
              <div className="pr-pl pr-rv">
                <small>Fast turnaround</small>
                <h3>12–24h direct review</h3>
                <p>
                  Our admin team reviews every incoming proposal and contacts
                  you via WhatsApp and Phone to verify banners, target dates,
                  and details.
                </p>
              </div>
              <div className="pr-pl pr-rv">
                <small>Zero downtime</small>
                <h3>One-click admin approval &amp; live sync</h3>
                <p>
                  Once terms and creatives are mutually agreed upon, our
                  administrative panel approves and deploys your campaign
                  directly to the homepage instantly in real time.
                </p>
              </div>
            </div>

            <div className="pr-tm pr-rv">
              <h3>Official partnership terms</h3>
              <ul>
                <li>
                  <span className="ck">
                    <PromoIcon name="ck8" />
                  </span>
                  <span>
                    All promotional campaigns must provide genuine value, student
                    discounts, or campus-relevant services to DIU students and
                    faculty.
                  </span>
                </li>
                <li>
                  <span className="ck">
                    <PromoIcon name="ck8" />
                  </span>
                  <span>
                    Misleading, illegal, political, gambling, or adult
                    promotional content is strictly prohibited.
                  </span>
                </li>
                <li>
                  <span className="ck">
                    <PromoIcon name="ck8" />
                  </span>
                  <span>
                    Every live campaign clearly displays a ‘Sponsored’ or
                    ‘Partner’ badge to uphold community trust and transparency.
                  </span>
                </li>
                <li>
                  <span className="ck">
                    <PromoIcon name="ck8" />
                  </span>
                  <span>
                    Our team reviews requests and contacts applicants within
                    12–24 hours via WhatsApp or Phone to verify banner creative
                    and terms.
                  </span>
                </li>
                <li>
                  <span className="ck">
                    <PromoIcon name="ck8" />
                  </span>
                  <span>
                    Promotion banners are activated on the homepage as soon as
                    the mutual agreement is approved by the admin team.
                  </span>
                </li>
              </ul>
            </div>

            <div className="pr-dk pr-rv">
              <div>
                <small>
                  <i />
                  Direct maintainer desk &middot; typical response &lt; 1 hour
                </small>
                <h3>
                  Have custom sponsorship questions or need design help?
                </h3>
                <p>
                  Looking for custom semester contracts, multi-club festival
                  sponsorships, or assistance with banner sizing? Reach our lead
                  maintainers directly.
                </p>
              </div>
              <div className="bt">
                <a
                  className="pr-b"
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <PromoIcon name="wa8" />
                  WhatsApp chat
                </a>
                <a className="pr-b" href={`mailto:${contactEmail}`}>
                  <PromoIcon name="ml8" />
                  {contactEmail}
                </a>
              </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="pr-sec">
            <div className="pr-fq">
              <div className="pr-sh">
                <span className="pr-ey">
                  <PromoIcon name="help" />
                  Got questions?
                </span>
                <h2>Frequently asked questions</h2>
                <p>
                  Everything you need to know about promoting your brand on
                  DIUSync.
                </p>
              </div>
              <div className="pr-fl" id="prf">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="pr-qi pr-rv"
                      data-o={isOpen ? "true" : "false"}
                    >
                      <button
                        type="button"
                        className="pr-qb"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      >
                        <span>{item.q}</span>
                        <span className="pl">
                          <PromoIcon name="pl8" />
                        </span>
                      </button>
                      <div className="pr-qa">
                        <div>
                          <p>{item.a}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* FINAL CTA */}
          <div className="pr-fin pr-rv">
            <div>
              <small>Ready to launch?</small>
              <h2>Want to get promoted on DIUSync?</h2>
              <p>
                Click the button below to open our promotion request form. Enter
                your details, choose your preferred package, and our team will
                get in touch directly.
              </p>
            </div>
            <button
              type="button"
              className="pr-b"
              onClick={() => openModal()}
            >
              Open request form
              <PromoIcon name="arr" />
            </button>
          </div>
        </div>
      </main>

      {/* REQUEST MODAL */}
      <div
        className={`msc${modalOpen ? " on" : ""}`}
        id="msc"
        onClick={closeModal}
      />
      <div
        className={`mo${modalOpen ? " on" : ""}`}
        id="mo"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mt"
      >
        {!submitted ? (
          <div id="fv">
            <div className="top">
              <div>
                <h2 id="mt">Promotion request</h2>
                <p>
                  Tell us about your brand. Our team contacts you within 12–24
                  hours via WhatsApp or phone.
                </p>
              </div>
              <button
                type="button"
                className="x"
                id="mx"
                aria-label="Close"
                onClick={closeModal}
              >
                <PromoIcon name="x8" />
              </button>
            </div>
            <form id="mf" onSubmit={handleSubmit} noValidate>
              <div className="g2">
                <div>
                  <label className="t" htmlFor="fb">
                    Brand or club name <b>*</b>
                  </label>
                  <input
                    ref={brandInputRef}
                    className="in"
                    id="fb"
                    autoComplete="organization"
                    value={brandName}
                    onChange={(e) => {
                      setBrandName(e.target.value);
                      if (errors.fb) setErrors((prev) => ({ ...prev, fb: false }));
                    }}
                    aria-invalid={errors.fb ? "true" : undefined}
                  />
                  <p className="er" id="e-fb" hidden={!errors.fb}>
                    Enter your brand or club name.
                  </p>
                </div>
                <div>
                  <label className="t" htmlFor="fp">
                    WhatsApp / phone <b>*</b>
                  </label>
                  <input
                    ref={phoneInputRef}
                    className="in"
                    id="fp"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="01XXXXXXXXX"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.fp) setErrors((prev) => ({ ...prev, fp: false }));
                    }}
                    aria-invalid={errors.fp ? "true" : undefined}
                  />
                  <p className="er" id="e-fp" hidden={!errors.fp}>
                    Enter a valid phone number.
                  </p>
                </div>
              </div>

              <label className="t" htmlFor="fk">
                Package <b>*</b>
              </label>
              <div className="sw">
                <select
                  className="sl"
                  id="fk"
                  value={selectedPackageId}
                  onChange={(e) => setSelectedPackageId(e.target.value)}
                >
                  {packages.map((pkg) => {
                    const priceClean = (pkg.price || "").replace(/^৳\s*/, "৳");
                    const durClean = (pkg.duration || "")
                      .replace(/^\/\s*/, "")
                      .replace(/\s*live$/i, "");
                    return (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} &ndash; {priceClean} / {durClean}
                      </option>
                    );
                  })}
                </select>
                <PromoIcon name="chev" />
              </div>

              <div className="g2">
                <div>
                  <label className="t" htmlFor="fe">
                    Email (optional)
                  </label>
                  <input
                    ref={emailInputRef}
                    className="in"
                    id="fe"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.fe) setErrors((prev) => ({ ...prev, fe: false }));
                    }}
                    aria-invalid={errors.fe ? "true" : undefined}
                  />
                  <p className="er" id="e-fe" hidden={!errors.fe}>
                    Enter a valid email.
                  </p>
                </div>
                <div>
                  <label className="t" htmlFor="fl">
                    Banner upload (optional)
                    <small>Max 1200×450px</small>
                  </label>
                  <input
                    ref={fileInputRef}
                    id="fl"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleBannerFileSelect}
                    style={{ display: "none" }}
                  />
                  <div className="up-box">
                    {bannerImageUrl && (
                      <div className="up-pv">
                        <img
                          src={normalizeMediaUrl(bannerImageUrl)}
                          alt="Banner preview"
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      className="up"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                      aria-invalid={bannerError ? "true" : undefined}
                    >
                      <span className="up-l">
                        <PromoIcon name="upload" />
                        <span>
                          {uploadingImage
                            ? "Uploading..."
                            : bannerImageUrl
                              ? "Change banner"
                              : "Upload banner"}
                        </span>
                      </span>
                      <span className="up-tag">
                        {bannerDims || "1200×450px"}
                      </span>
                    </button>
                    {bannerImageUrl && (
                      <button
                        type="button"
                        className="up-rm"
                        aria-label="Remove banner image"
                        onClick={() => {
                          setBannerImageUrl("");
                          setBannerDims("");
                          setBannerError("");
                        }}
                      >
                        <PromoIcon name="x8" />
                      </button>
                    )}
                  </div>
                  <p className="er" id="e-fl" hidden={!bannerError}>
                    {bannerError}
                  </p>
                </div>
              </div>

              <label className="t" htmlFor="fm">
                Message (optional)
              </label>
              <textarea
                id="fm"
                placeholder="Campaign dates, offer, or anything we should know"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />

              <button
                className="pr-b p w go"
                type="submit"
                disabled={submitting || uploadingImage}
              >
                {submitting
                  ? "Sending..."
                  : uploadingImage
                    ? "Uploading banner..."
                    : "Send request"}
                <PromoIcon name="arr" />
              </button>
            </form>
          </div>
        ) : (
          <div className="dn" id="dn">
            <div className="ck">
              <PromoIcon name="ck8" />
            </div>
            <h2>Request received</h2>
            <p>
              Thanks! Our team will contact you within 12–24 hours to verify
              your banner and details.
            </p>
            <button
              ref={doneCloseRef}
              type="button"
              className="pr-b"
              id="dc"
              onClick={closeModal}
            >
              Close
            </button>
          </div>
        )}
      </div>

      {/* TOAST */}
      <div
        className={`pr-ts${toastOn ? " on" : ""}`}
        id="ts"
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>

      <SiteFooter />
    </div>
  );
}
