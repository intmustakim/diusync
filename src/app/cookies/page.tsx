"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Cookie,
  ShieldCheck,
  Smartphone,
  Trash2,
  Info,
  Database,
  ExternalLink,
  CheckCircle2,
  Mail,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "@/app/privacy/privacy.css";

const TOC_LINKS = [
  { id: "sum", label: "Summary at a glance" },
  { id: "s1", label: "1. What are cookies & local storage?" },
  { id: "s2", label: "2. Technologies we use" },
  { id: "s3", label: "3. Stored preferences & purposes" },
  { id: "s4", label: "4. Third-party advertising cookies" },
  { id: "s5", label: "5. Managing & clearing your cookies" },
  { id: "s6", label: "6. Questions & contact" },
];

export default function CookiePolicyPage() {
  useTrackVisit();
  const [activeId, setActiveId] = useState<string>("sum");
  const [cleared, setCleared] = useState<boolean>(false);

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

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      setActiveId(id);
    }
  };

  const handleClearData = () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.clear();
        sessionStorage.clear();
        setCleared(true);
        setTimeout(() => setCleared(false), 3000);
      }
    } catch {
      // ignore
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
              <Cookie className="i" strokeWidth={1.7} />
              Transparent device storage
            </span>
            <h1>Cookie policy</h1>
            <p>
              This policy explains how DIUSync uses cookies and client-side device storage, why we use them, and how you have complete control over your preferences.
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
                  <ShieldCheck className="i" strokeWidth={1.7} />
                </span>
                <h3>Zero personal tracking</h3>
                <p>
                  We do not set intrusive third-party cookies or sell your browsing history to advertising data brokers.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <Smartphone className="i" strokeWidth={1.7} />
                </span>
                <h3>Instant offline preferences</h3>
                <p>
                  We utilize client-side localStorage to remember your batch, department, and theme without network lag.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <Trash2 className="i" strokeWidth={1.7} />
                </span>
                <h3>Full student control</h3>
                <p>
                  You can inspect, manage, or purge all locally saved routine preferences at any time with one click.
                </p>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* DOCUMENT BODY WITH STICKY TABLE OF CONTENTS                    */}
          {/* ============================================================== */}
          <div className="dl doc-dl">
            <nav className="toc" aria-label="Cookie policy contents">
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
                    <Info className="i" strokeWidth={1.7} />
                  </span>
                  1. What are cookies &amp; local storage?
                </div>
                <p>
                  Cookies are small text snippets placed on your device by websites to preserve session state, remember user settings, and analyze anonymous traffic patterns.
                </p>
                <p>
                  In addition to standard cookies, DIUSync relies primarily on modern HTML5 <code>localStorage</code>. Unlike traditional cookies, local storage values stay on your local phone or laptop and are never transmitted to a server with every page load. This keeps page loads instantaneous, reduces mobile cellular data consumption, and safeguards your student privacy.
                </p>
              </section>

              {/* SECTION 2 */}
              <section className="sx" id="s2">
                <div className="sh2">
                  <span className="ic">
                    <Database className="i" strokeWidth={1.7} />
                  </span>
                  2. Technologies we use
                </div>
                <p>We classify our storage mechanisms into three distinct functional categories:</p>
                <ul className="bl">
                  <li>
                    <b>Essential client storage (localStorage):</b> Strictly required to preserve your department, batch, and section filter selections so you don&apos;t have to reconfigure them each time you visit.
                  </li>
                  <li>
                    <b>Session state (sessionStorage):</b> Temporary data used while comparing routines or previewing exam schedules, discarded automatically as soon as you close your browser tab.
                  </li>
                  <li>
                    <b>Third-party ad delivery cookies:</b> Optional cookies placed by Google AdSense to serve contextually relevant campus ads that help fund hosting costs.
                  </li>
                </ul>
              </section>

              {/* SECTION 3 */}
              <section className="sx" id="s3">
                <div className="sh2">
                  <span className="ic">
                    <Cookie className="i" strokeWidth={1.7} />
                  </span>
                  3. Stored preferences &amp; purposes
                </div>
                <p>Here is an itemized breakdown of what DIUSync stores on your device:</p>
                <ul className="bl">
                  <li>
                    <code>saved_routine</code>: Your selected Department, Batch, and Section for instant 1-tap routine retrieval.
                  </li>
                  <li>
                    <code>favorite_teachers</code>: List of bookmarked faculty initials to facilitate easy consultation searches.
                  </li>
                  <li>
                    <code>routine_theme</code> &amp; <code>diusync_lang</code>: Your chosen display theme (Dark, Light, System) and language preference (English or Bengali).
                  </li>
                  <li>
                    <code>fcm_push_token</code>: Only created if you explicitly click &ldquo;Allow Notifications&rdquo; to receive instant alerts when a new semester routine is published.
                  </li>
                </ul>
              </section>

              {/* SECTION 4 */}
              <section className="sx" id="s4">
                <div className="sh2">
                  <span className="ic">
                    <ExternalLink className="i" strokeWidth={1.7} />
                  </span>
                  4. Third-party advertising cookies
                </div>
                <p>
                  Google is a third-party vendor on DIUSync. It may use cookies—such as the DoubleClick cookie—to serve ads based on visits to this and other websites across the internet.
                </p>
                <p>
                  These cookies do not collect sensitive student records, university credentials, or individual identities. You can opt out of personalized advertising at any time by visiting Google&apos;s Ad Settings:
                </p>
                <div className="bt">
                  <a
                    className="btn"
                    href="https://myadcenter.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="i" strokeWidth={1.7} />
                    Google My Ad Center
                  </a>
                  <a
                    className="btn"
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="i" strokeWidth={1.7} />
                    AboutAds Choice Tool
                  </a>
                </div>
              </section>

              {/* SECTION 5 */}
              <section className="sx" id="s5">
                <div className="sh2">
                  <span className="ic">
                    <Trash2 className="i" strokeWidth={1.7} />
                  </span>
                  5. Managing &amp; clearing your cookies
                </div>
                <p>
                  You have complete authority over your device storage. You can configure your browser to block cookies, clear cached site data, or disable local storage entirely.
                </p>
                <p>
                  Alternatively, you can instantly wipe all preferences saved by DIUSync on this device using the button below:
                </p>
                <div className="mg">
                  <div>
                    <b>Clear all stored routine preferences</b>
                    <span>
                      Permanently delete saved batch, section, favorite teachers, and dark mode settings from this browser.
                    </span>
                  </div>
                  <button type="button" className="btn" onClick={handleClearData}>
                    <Trash2 className="i" strokeWidth={1.7} />
                    {cleared ? "Preferences cleared!" : "Clear my stored data"}
                  </button>
                </div>
              </section>

              {/* SECTION 6 */}
              <section className="sx" id="s6">
                <div className="sh2">
                  <span className="ic">
                    <Mail className="i" strokeWidth={1.7} />
                  </span>
                  6. Questions &amp; contact
                </div>
                <p>
                  If you have questions regarding our cookie practices, technical storage, or data policies, feel free to reach out to our team:
                </p>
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
