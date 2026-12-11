"use client";

import { useState, useEffect, useMemo, useRef } from "react";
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
  Search,
  ArrowRight,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "@/app/privacy/privacy.css";

interface CookieSectionMeta {
  id: string;
  title: string;
  color: string;
  searchText: string;
}

const COOKIE_SECTIONS: CookieSectionMeta[] = [
  {
    id: "s1",
    title: "What are cookies & local storage?",
    color: "#2563eb",
    searchText: "cookies small text snippets html5 localstorage offline speed student privacy",
  },
  {
    id: "s2",
    title: "Technologies we use",
    color: "#16a34a",
    searchText: "essential client storage localstorage sessionstorage third-party ad delivery google adsense",
  },
  {
    id: "s3",
    title: "Stored preferences & purposes",
    color: "#7c3aed",
    searchText: "saved_routine favorite_teachers routine_theme diusync_lang fcm_push_token dark light",
  },
  {
    id: "s4",
    title: "Third-party advertising cookies",
    color: "#d97706",
    searchText: "google third-party doubleclick personalized advertising myadcenter aboutads choices",
  },
  {
    id: "s5",
    title: "Managing & clearing your cookies",
    color: "#e11d48",
    searchText: "managing clearing block cookies wipe clear all stored routine preferences browser",
  },
  {
    id: "s6",
    title: "Questions & contact",
    color: "#db2777",
    searchText: "questions contact cookie practices technical storage data policies contact@diusync.com",
  },
];

export default function CookiePolicyPage() {
  useTrackVisit();
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string>("");
  const [cleared, setCleared] = useState<boolean>(false);
  const tocRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const visibleSections = useMemo(() => {
    const s = query.trim().toLowerCase();
    if (!s) return COOKIE_SECTIONS.map((item, idx) => ({ item, idx }));
    return COOKIE_SECTIONS.map((item, idx) => ({ item, idx })).filter(({ item }) =>
      `${item.title} ${item.searchText}`.toLowerCase().includes(s)
    );
  }, [query]);

  useEffect(() => {
    const els = visibleSections
      .map(({ item }) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!els.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) {
          const id = vis.target.id;
          setActiveId(id);
          if (typeof window !== "undefined" && window.innerWidth < 1000) {
            tocRefs.current[id]?.scrollIntoView({
              inline: "center",
              block: "nearest",
            });
          }
        }
      },
      { rootMargin: "-25% 0px -60% 0px" }
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [visibleSections]);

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
      <main id="top" className="privacy-page flex-1 w-full pb-16">
        <div className="w">
          {/* HERO */}
          <div className="ab-h">
            <span className="ab-ey">
              <i />
              Transparent device storage
            </span>
            <h1>
              Cookie <mark>policy.</mark>
            </h1>
            <p className="ab-ld">
              This policy explains how DIUSync uses cookies and client-side device storage, why we use them, and how you have complete control over your preferences.
            </p>
            <div className="ab-meta">
              Last updated: October 2026 · Applies to diusync.com
            </div>
            <div className="ab-cta">
              <a className="ab-b p" href="#guide">
                Explore storage breakdown
                <ArrowRight className="i" strokeWidth={1.7} />
              </a>
              <button type="button" className="ab-b" onClick={handleClearData}>
                <Trash2 className="i" strokeWidth={1.7} />
                {cleared ? "Preferences cleared!" : "Clear stored data"}
              </button>
            </div>
          </div>

          {/* SUMMARY AT A GLANCE */}
          <div className="ab-sec ab-sh" id="sum">
            <span className="ab-ey">
              <CheckCircle2 className="i" strokeWidth={1.7} />
              Overview
            </span>
            <h2>Summary at a glance</h2>
            <p>
              Fast, local-first storage built to respect your device and cellular data.
            </p>
            <div className="ab-ft">
              <div className="ab-f" style={{ "--k": "#2563eb" } as React.CSSProperties}>
                <span className="ic">
                  <ShieldCheck className="i" strokeWidth={1.7} />
                </span>
                <h3>Zero personal tracking</h3>
                <p>
                  We do not set intrusive third-party cookies or sell your browsing history to advertising data brokers.
                </p>
              </div>
              <div className="ab-f" style={{ "--k": "#16a34a" } as React.CSSProperties}>
                <span className="ic">
                  <Smartphone className="i" strokeWidth={1.7} />
                </span>
                <h3>Instant offline preferences</h3>
                <p>
                  We utilize client-side localStorage to remember your batch, department, and theme without network lag.
                </p>
              </div>
              <div className="ab-f" style={{ "--k": "#7c3aed" } as React.CSSProperties}>
                <span className="ic">
                  <Trash2 className="i" strokeWidth={1.7} />
                </span>
                <h3>Full student control</h3>
                <p>
                  You can inspect, manage, or purge all locally saved routine preferences at any time with one click.
                </p>
              </div>
            </div>
          </div>

          {/* COOKIE SECTIONS WITH SEARCH + STICKY TOC */}
          <div className="ab-sec ab-sh" id="guide">
            <span className="ab-ey">
              <Cookie className="i" strokeWidth={1.7} />
              Full documentation
            </span>
            <h2>How device storage works</h2>
            <p>
              Search or jump straight to any section below to view stored keys or clear local preferences.
            </p>

            <div className="ab-gd">
              <label className="ab-sr">
                <Search className="i" strokeWidth={1.7} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search cookie policy, e.g. localStorage or token"
                  aria-label="Search cookie policy"
                  autoComplete="off"
                />
              </label>

              <nav className="ab-tc" aria-label="On this page">
                <small>On this page</small>
                {visibleSections.map(({ item, idx }) => (
                  <a
                    key={item.id}
                    ref={(el) => {
                      tocRefs.current[item.id] = el;
                    }}
                    href={`#${item.id}`}
                    className={activeId === item.id ? "on" : ""}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveId(item.id);
                      document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    <b>{idx + 1}</b>
                    {item.title}
                  </a>
                ))}
              </nav>

              <div className="ab-ls">
                {visibleSections.length === 0 ? (
                  <div className="ab-ne">
                    <b>Nothing matches</b>
                    Try a different keyword, like localStorage, saved_routine, or clear.
                  </div>
                ) : (
                  visibleSections.map(({ item, idx }) => {
                    const stepNum = ("0" + (idx + 1)).slice(-2);
                    const isOn = activeId === item.id;

                    if (item.id === "s1") {
                      return (
                        <article
                          key="s1"
                          id="s1"
                          className={`ab-s ${isOn ? "on" : ""}`}
                          style={{ "--k": item.color } as React.CSSProperties}
                        >
                          <div className="ab-st">
                            <span className="ic">
                              <Info className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>1. What are cookies &amp; local storage?</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              Cookies are small text snippets placed on your device by websites to preserve session state, remember user settings, and analyze anonymous traffic patterns.
                            </p>
                            <p>
                              In addition to standard cookies, DIUSync relies primarily on modern HTML5 <code>localStorage</code>. Unlike traditional cookies, local storage values stay on your local phone or laptop and are never transmitted to a server with every page load. This keeps page loads instantaneous, reduces mobile cellular data consumption, and safeguards your student privacy.
                            </p>
                          </div>
                        </article>
                      );
                    }

                    if (item.id === "s2") {
                      return (
                        <article
                          key="s2"
                          id="s2"
                          className={`ab-s ${isOn ? "on" : ""}`}
                          style={{ "--k": item.color } as React.CSSProperties}
                        >
                          <div className="ab-st">
                            <span className="ic">
                              <Database className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>2. Technologies we use</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              We classify our storage mechanisms into three distinct functional categories:
                            </p>
                            <ul>
                              <li>
                                <span>
                                  <b>Essential client storage (localStorage):</b> Strictly required to preserve your department, batch, and section filter selections so you don&apos;t have to reconfigure them each time you visit.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Session state (sessionStorage):</b> Temporary data used while comparing routines or previewing exam schedules, discarded automatically as soon as you close your browser tab.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Third-party ad delivery cookies:</b> Optional cookies placed by Google AdSense to serve contextually relevant campus ads that help fund hosting costs.
                                </span>
                              </li>
                            </ul>
                          </div>
                        </article>
                      );
                    }

                    if (item.id === "s3") {
                      return (
                        <article
                          key="s3"
                          id="s3"
                          className={`ab-s ${isOn ? "on" : ""}`}
                          style={{ "--k": item.color } as React.CSSProperties}
                        >
                          <div className="ab-st">
                            <span className="ic">
                              <Cookie className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>3. Stored preferences &amp; purposes</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              Here is an itemized breakdown of what DIUSync stores on your device:
                            </p>
                            <ul>
                              <li>
                                <span>
                                  <code>saved_routine</code>: Your selected Department, Batch, and Section for instant 1-tap routine retrieval.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <code>favorite_teachers</code>: List of bookmarked faculty initials to facilitate easy consultation searches.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <code>routine_theme</code> &amp; <code>diusync_lang</code>: Your chosen display theme (Dark, Light, System) and language preference (English or Bengali).
                                </span>
                              </li>
                              <li>
                                <span>
                                  <code>fcm_push_token</code>: Only created if you explicitly click &ldquo;Allow Notifications&rdquo; to receive instant alerts when a new semester routine is published.
                                </span>
                              </li>
                            </ul>
                          </div>
                        </article>
                      );
                    }

                    if (item.id === "s4") {
                      return (
                        <article
                          key="s4"
                          id="s4"
                          className={`ab-s ${isOn ? "on" : ""}`}
                          style={{ "--k": item.color } as React.CSSProperties}
                        >
                          <div className="ab-st">
                            <span className="ic">
                              <ExternalLink className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>4. Third-party advertising cookies</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              Google is a third-party vendor on DIUSync. It may use cookies—such as the DoubleClick cookie—to serve ads based on visits to this and other websites across the internet.
                            </p>
                            <p>
                              These cookies do not collect sensitive student records, university credentials, or individual identities. You can opt out of personalized advertising at any time by visiting Google&apos;s Ad Settings:
                            </p>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                              <a
                                className="ab-op"
                                href="https://myadcenter.google.com/"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="i" strokeWidth={1.7} />
                                Google My Ad Center
                              </a>
                              <a
                                className="ab-op"
                                href="https://www.aboutads.info/choices/"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="i" strokeWidth={1.7} />
                                AboutAds Choice Tool
                              </a>
                            </div>
                          </div>
                        </article>
                      );
                    }

                    if (item.id === "s5") {
                      return (
                        <article
                          key="s5"
                          id="s5"
                          className={`ab-s ${isOn ? "on" : ""}`}
                          style={{ "--k": item.color } as React.CSSProperties}
                        >
                          <div className="ab-st">
                            <span className="ic">
                              <Trash2 className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>5. Managing &amp; clearing your cookies</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              You have complete authority over your device storage. You can configure your browser to block cookies, clear cached site data, or disable local storage entirely.
                            </p>
                            <p>
                              Alternatively, you can instantly wipe all preferences saved by DIUSync on this device using the button below:
                            </p>
                            <div className="ab-mg-box">
                              <div>
                                <b>Clear all stored routine preferences</b>
                                <span>
                                  Permanently delete saved batch, section, favorite teachers, and dark mode settings from this browser.
                                </span>
                              </div>
                              <button type="button" className="ab-op" style={{ marginTop: 0 }} onClick={handleClearData}>
                                <Trash2 className="i" strokeWidth={1.7} />
                                {cleared ? "Preferences cleared!" : "Clear my stored data"}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    }

                    return (
                      <article
                        key="s6"
                        id="s6"
                        className={`ab-s ${isOn ? "on" : ""}`}
                        style={{ "--k": item.color } as React.CSSProperties}
                      >
                        <div className="ab-st">
                          <span className="ic">
                            <Mail className="i" strokeWidth={1.7} />
                          </span>
                          <div>
                            <small>SECTION {stepNum}</small>
                            <h3>6. Questions &amp; contact</h3>
                          </div>
                        </div>
                        <div className="ab-body">
                          <p>
                            If you have questions regarding our cookie practices, technical storage, or data policies, feel free to reach out to our team:
                          </p>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                            <Link className="ab-op" href="/contact">
                              Contact page
                              <ArrowRight className="i" strokeWidth={1.7} />
                            </Link>
                            <a className="ab-op" href="mailto:contact@diusync.com">
                              contact@diusync.com
                            </a>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* INVERTED CONTACT CARD */}
          <div className="ab-sp">
            <div className="ab-sp-hd">
              <span className="ic">
                <Cookie className="i" strokeWidth={1.7} />
              </span>
              <div>
                <h2>Need help with stored settings?</h2>
                <small>Client-first architecture — zero invasive tracking cookies.</small>
              </div>
            </div>
            <p>
              If you have questions regarding our cookie practices, technical storage, or data policies, feel free to reach out to our team.
            </p>
            <div className="bt">
              <Link className="ab-b" href="/contact">
                <Mail className="i" strokeWidth={1.7} />
                Contact page
              </Link>
              <a className="ab-b" href="mailto:contact@diusync.com">
                contact@diusync.com
              </a>
            </div>
            <span className="ab-em">contact@diusync.com</span>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
