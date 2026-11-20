"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  UserCheck,
  Smartphone,
  FileText,
  Info,
  Database,
  Cookie,
  Trash2,
  ExternalLink,
  Lock,
  Mail,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "./privacy.css";

const TOC_LINKS = [
  { id: "sum", label: "Summary at a glance" },
  { id: "s1", label: "1. Overview & scope" },
  { id: "s2", label: "2. Information we collect" },
  { id: "s3", label: "3. Cookies & local storage" },
  { id: "s4", label: "4. Advertising & Google AdSense" },
  { id: "s5", label: "5. Data security & hosting" },
  { id: "s6", label: "6. Questions & contact" },
];

export default function PrivacyPolicyPage() {
  useTrackVisit();
  const [activeId, setActiveId] = useState<string>("sum");
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    const sectionIds = ["sum", "s1", "s2", "s3", "s4", "s5", "s6"];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleClearData = () => {
    try {
      localStorage.clear();
    } catch {}
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      setActiveId(id);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="privacy-page flex-1 w-full">
        <div className="w">
          {/* ============================================================== */}
          {/* HERO SECTION                                                   */}
          {/* ============================================================== */}
          <div className="ph">
            <span className="ey">
              <ShieldCheck className="i" strokeWidth={1.7} />
              Transparency &amp; security
            </span>
            <h1>Privacy policy</h1>
            <p>
              At DIUSync, we believe in privacy by design. We don’t require accounts to view class routines, we don’t sell personal data, and your schedule preferences remain on your device.
            </p>
            <div className="mt">Last updated: October 2026 · Applies to diusync.com</div>
          </div>

          {/* ============================================================== */}
          {/* SUMMARY AT A GLANCE                                            */}
          {/* ============================================================== */}
          <section className="sec" id="sum">
            <div className="sh2">
              <span className="ic">
                <CheckCircle2 className="i" strokeWidth={1.7} />
              </span>
              Summary at a glance
            </div>
            <div className="g3">
              <div className="cd">
                <span className="ic">
                  <UserCheck className="i" strokeWidth={1.7} />
                </span>
                <h3>No mandatory signups</h3>
                <p>
                  You can browse and search any department routine without creating an account or logging in.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <Smartphone className="i" strokeWidth={1.7} />
                </span>
                <h3>Client-side storage</h3>
                <p>
                  Your selected batch and section are stored locally in your browser for instant offline convenience.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <ShieldCheck className="i" strokeWidth={1.7} />
                </span>
                <h3>Zero commercial data sale</h3>
                <p>
                  We will never sell or monetize your individual student identity or personal routine habits.
                </p>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* DOCUMENT BODY WITH STICKY TABLE OF CONTENTS                    */}
          {/* ============================================================== */}
          <div className="dl doc-dl">
            <nav className="toc" aria-label="Policy contents">
              <h4>On this page</h4>
              <div id="toc">
                {TOC_LINKS.map((link) => (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    className={activeId === link.id ? "on" : ""}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo(link.id);
                    }}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </nav>

            <div className="doc">
              {/* SECTION 1 */}
              <section className="sx" id="s1">
                <div className="sh2">
                  <span className="ic">
                    <FileText className="i" strokeWidth={1.7} />
                  </span>
                  1. Overview &amp; scope
                </div>
                <p>
                  DIUSync (“we”, “our”, or “the platform”) is an independent, community-driven academic scheduling utility built by students for Daffodil International University (DIU).
                </p>
                <p>
                  This Privacy Policy describes what information is collected, how it is processed, and your privacy choices when using <b>diusync.com</b>, its progressive web app (PWA), and associated services.
                </p>
                <div className="co">
                  <Info className="i" strokeWidth={1.7} />
                  <span>
                    <b>Disclaimer:</b> DIUSync is an unofficial student-developed tool and is not officially operated by Daffodil International University administration. All routine schedules are parsed from publicly released university documents.
                  </span>
                </div>
              </section>

              {/* SECTION 2 */}
              <section className="sx" id="s2">
                <div className="sh2">
                  <span className="ic">
                    <Database className="i" strokeWidth={1.7} />
                  </span>
                  2. Information we collect
                </div>
                <h4>A. Information you provide voluntarily</h4>
                <ul className="bl">
                  <li>
                    <b>Routine preferences:</b> When you select your Department, Batch, and Section (or Teacher Initial), these choices are stored in your device’s <code>localStorage</code>.
                  </li>
                  <li>
                    <b>Contact &amp; feedback messages:</b> If you reach out to our team via the <b>Contact page</b> or email, we receive your provided name, email address, and message content solely to respond to your inquiry.
                  </li>
                </ul>
                <h4>B. Automatically collected technical data</h4>
                <ul className="bl">
                  <li>
                    <b>Aggregate analytics:</b> We record aggregate metrics (e.g. general page views, browser type, operating system) to optimize parsing speed and UI rendering.
                  </li>
                  <li>
                    <b>Device notifications (optional):</b> If you explicitly grant browser push notification permission, Firebase Cloud Messaging (FCM) generates an anonymized token to send you important class routine and examination schedule updates. You can revoke this anytime in your browser settings.
                  </li>
                </ul>
              </section>

              {/* SECTION 3 */}
              <section className="sx" id="s3">
                <div className="sh2">
                  <span className="ic">
                    <Cookie className="i" strokeWidth={1.7} />
                  </span>
                  3. Cookies &amp; local storage
                </div>
                <p>
                  DIUSync utilizes HTML5 LocalStorage to give students a lightning-fast experience. LocalStorage remains directly on your personal device and is not transmitted with every HTTP request.
                </p>
                <h4>What is stored locally</h4>
                <ul className="bl">
                  <li>Your saved batch &amp; section for 1-click routine loading.</li>
                  <li>Your preferred color theme (Light / Dark / System).</li>
                  <li>Your language preferences (English / Bengali).</li>
                </ul>
                <div className="mg">
                  <div>
                    <b>Manage your stored preferences</b>
                    <span>You can purge your saved routine and browser settings from this device anytime.</span>
                  </div>
                  <button type="button" className="btn" id="clr" onClick={handleClearData}>
                    <Trash2 className="i" strokeWidth={1.7} />
                    <span id="clt">{cleared ? "Cleared" : "Clear my stored data"}</span>
                  </button>
                </div>
              </section>

              {/* SECTION 4 */}
              <section className="sx" id="s4">
                <div className="sh2">
                  <span className="ic">
                    <ExternalLink className="i" strokeWidth={1.7} />
                  </span>
                  4. Advertising &amp; Google AdSense
                </div>
                <p>
                  To cover server hosting and parsing infrastructure costs, DIUSync may display non-intrusive advertisements served by <b>Google AdSense</b>.
                </p>
                <p>
                  Google uses cookies to serve ads based on a user’s prior visits to this website or other websites. Google’s use of advertising cookies enables it and its partners to serve ads based on your visit to our site and/or other sites on the Internet.
                </p>
                <p>
                  Users may opt out of personalized advertising by visiting{" "}
                  <a className="u" href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">
                    <b>Google Ads Settings</b>
                  </a>{" "}
                  or through{" "}
                  <a className="u" href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer">
                    <b>aboutads.info</b>
                  </a>.
                </p>
              </section>

              {/* SECTION 5 */}
              <section className="sx" id="s5">
                <div className="sh2">
                  <span className="ic">
                    <Lock className="i" strokeWidth={1.7} />
                  </span>
                  5. Data security &amp; hosting
                </div>
                <p>
                  We implement industry-standard security measures, including 256-bit SSL encryption (HTTPS) across all connections, hardened database access rules via Firebase, and zero exposed administrative secrets.
                </p>
                <p>
                  No method of internet transmission or electronic storage is 100% secure, but we maintain proactive security practices to keep DIUSync resilient and safe.
                </p>
              </section>

              {/* SECTION 6 */}
              <section className="sx" id="s6">
                <div className="sh2">
                  <span className="ic">
                    <Mail className="i" strokeWidth={1.7} />
                  </span>
                  6. Questions &amp; contact
                </div>
                <p>If you have any questions about this policy or how your data is handled, reach out to us.</p>
                <div className="bt">
                  <Link className="btn p" href="/contact">
                    <Mail className="i" strokeWidth={1.7} />
                    Contact page
                  </Link>
                  <a className="btn" href="mailto:diusync@gmail.com">
                    diusync@gmail.com
                  </a>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
