"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  UserCheck,
  Smartphone,
  FileText,
  Database,
  Cookie,
  Trash2,
  ExternalLink,
  Lock,
  Mail,
  Search,
  ArrowRight,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "./privacy.css";

interface PolicySectionMeta {
  id: string;
  title: string;
  color: string;
  searchText: string;
}

const POLICY_SECTIONS: PolicySectionMeta[] = [
  {
    id: "s1",
    title: "Overview & scope",
    color: "#2563eb",
    searchText:
      "overview scope independent community academic scheduling utility student diusync.com progressive web app pwa disclaimer unofficial daffodil international university",
  },
  {
    id: "s2",
    title: "Information we collect",
    color: "#16a34a",
    searchText:
      "information collect voluntarily routine preferences department batch section teacher initial localstorage contact feedback messages email automatically collected analytics firebase cloud messaging fcm push notification",
  },
  {
    id: "s3",
    title: "Cookies & local storage",
    color: "#7c3aed",
    searchText:
      "cookies local storage html5 saved batch section theme light dark system language english bengali manage clear stored data",
  },
  {
    id: "s4",
    title: "Advertising & Google AdSense",
    color: "#d97706",
    searchText:
      "advertising google adsense cookies personalized ads settings aboutads.info hosting infrastructure",
  },
  {
    id: "s5",
    title: "Data security & hosting",
    color: "#0d9488",
    searchText:
      "data security hosting 256-bit ssl encryption https firebase access rules secrets resilient safe",
  },
  {
    id: "s6",
    title: "Questions & contact",
    color: "#db2777",
    searchText:
      "questions contact policy data handled contact@diusync.com",
  },
];

export default function PrivacyPolicyPage() {
  useTrackVisit();
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string>("");
  const [cleared, setCleared] = useState(false);
  const tocRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const visibleSections = useMemo(() => {
    const s = query.trim().toLowerCase();
    if (!s) return POLICY_SECTIONS.map((item, idx) => ({ item, idx }));
    return POLICY_SECTIONS.map((item, idx) => ({ item, idx })).filter(({ item }) =>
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
      localStorage.clear();
    } catch {}
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="privacy-page flex-1 w-full pb-16">
        <div className="w">
          {/* HERO */}
          <div className="ab-h">
            <span className="ab-ey">
              <i />
              Transparency &amp; security
            </span>
            <h1>
              Privacy <mark>policy.</mark>
            </h1>
            <p className="ab-ld">
              At DIUSync, we believe in privacy by design. We don&rsquo;t require accounts to view class routines, we don&rsquo;t sell personal data, and your schedule preferences remain on your device.
            </p>
            <div className="ab-meta">
              Last updated: October 2026 · Applies to diusync.com
            </div>
            <div className="ab-cta">
              <a className="ab-b p" href="#guide">
                Read full policy
                <ArrowRight className="i" strokeWidth={1.7} />
              </a>
              <Link className="ab-b" href="/contact">
                Contact maintainers
              </Link>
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
              Core privacy principles that protect every student using DIU Sync.
            </p>
            <div className="ab-ft">
              <div className="ab-f" style={{ "--k": "#2563eb" } as React.CSSProperties}>
                <span className="ic">
                  <UserCheck className="i" strokeWidth={1.7} />
                </span>
                <h3>No mandatory signups</h3>
                <p>
                  You can browse and search any department routine without creating an account or logging in.
                </p>
              </div>
              <div className="ab-f" style={{ "--k": "#16a34a" } as React.CSSProperties}>
                <span className="ic">
                  <Smartphone className="i" strokeWidth={1.7} />
                </span>
                <h3>Client-side storage</h3>
                <p>
                  Your selected batch and section are stored locally in your browser for instant offline convenience.
                </p>
              </div>
              <div className="ab-f" style={{ "--k": "#7c3aed" } as React.CSSProperties}>
                <span className="ic">
                  <ShieldCheck className="i" strokeWidth={1.7} />
                </span>
                <h3>Zero commercial data sale</h3>
                <p>
                  We will never sell or monetize your individual student identity or personal routine habits.
                </p>
              </div>
            </div>
          </div>

          {/* POLICY SECTIONS WITH SEARCH + STICKY TOC */}
          <div className="ab-sec ab-sh" id="guide">
            <span className="ab-ey">
              <FileText className="i" strokeWidth={1.7} />
              Full documentation
            </span>
            <h2>How your privacy works</h2>
            <p>
              Search or jump straight to any section below to understand what data is stored and why.
            </p>

            <div className="ab-gd">
              <label className="ab-sr">
                <Search className="i" strokeWidth={1.7} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search privacy policy, e.g. cookies or adsense"
                  aria-label="Search privacy policy"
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
                    Try a different keyword, like cookies, security, or adsense.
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
                              <FileText className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>1. Overview &amp; scope</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              DIUSync (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;the platform&rdquo;) is an independent, community-driven academic scheduling utility built by students for Daffodil International University (DIU).
                            </p>
                            <p>
                              This Privacy Policy describes what information is collected, how it is processed, and your privacy choices when using <b>diusync.com</b>, its progressive web app (PWA), and associated services.
                            </p>
                            <div className="ab-gl">
                              <b className="badge">Disclaimer</b>
                              <span>
                                DIUSync is an unofficial student-developed tool and is not officially operated by Daffodil International University administration. All routine schedules are parsed from publicly released university documents.
                              </span>
                            </div>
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
                              <h3>2. Information we collect</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <h4>A. Information you provide voluntarily</h4>
                            <ul>
                              <li>
                                <span>
                                  <b>Routine preferences:</b> When you select your Department, Batch, and Section (or Teacher Initial), these choices are stored in your device&rsquo;s <code>localStorage</code>.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Contact &amp; feedback messages:</b> If you reach out to our team via the <b>Contact page</b> or email, we receive your provided name, email address, and message content solely to respond to your inquiry.
                                </span>
                              </li>
                            </ul>
                            <h4>B. Automatically collected technical data</h4>
                            <ul>
                              <li>
                                <span>
                                  <b>Aggregate analytics:</b> We record aggregate metrics (e.g. general page views, browser type, operating system) to optimize parsing speed and UI rendering.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Device notifications (optional):</b> If you explicitly grant browser push notification permission, Firebase Cloud Messaging (FCM) generates an anonymized token to send you important class routine and examination schedule updates. You can revoke this anytime in your browser settings.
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
                              <h3>3. Cookies &amp; local storage</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              DIUSync utilizes HTML5 LocalStorage to give students a lightning-fast experience. LocalStorage remains directly on your personal device and is not transmitted with every HTTP request.
                            </p>
                            <h4>What is stored locally</h4>
                            <ul>
                              <li><span>Your saved batch &amp; section for 1-click routine loading.</span></li>
                              <li><span>Your preferred color theme (Light / Dark / System).</span></li>
                              <li><span>Your language preferences (English / Bengali).</span></li>
                            </ul>
                            <div className="ab-mg-box">
                              <div>
                                <b>Manage your stored preferences</b>
                                <span>
                                  You can purge your saved routine and browser settings from this device anytime.
                                </span>
                              </div>
                              <button type="button" className="ab-op" style={{ marginTop: 0 }} onClick={handleClearData}>
                                <Trash2 className="i" strokeWidth={1.7} />
                                <span>{cleared ? "Cleared" : "Clear my stored data"}</span>
                              </button>
                            </div>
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
                              <h3>4. Advertising &amp; Google AdSense</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              To cover server hosting and parsing infrastructure costs, DIUSync may display non-intrusive advertisements served by <b>Google AdSense</b>.
                            </p>
                            <p>
                              Google uses cookies to serve ads based on a user&rsquo;s prior visits to this website or other websites. Google&rsquo;s use of advertising cookies enables it and its partners to serve ads based on your visit to our site and/or other sites on the Internet.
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
                              <Lock className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>5. Data security &amp; hosting</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              We implement industry-standard security measures, including 256-bit SSL encryption (HTTPS) across all connections, hardened database access rules via Firebase, and zero exposed administrative secrets.
                            </p>
                            <p>
                              No method of internet transmission or electronic storage is 100% secure, but we maintain proactive security practices to keep DIUSync resilient and safe.
                            </p>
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
                            If you have any questions about this policy or how your data is handled, reach out to us.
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
                <ShieldCheck className="i" strokeWidth={1.7} />
              </span>
              <div>
                <h2>Questions about privacy?</h2>
                <small>Transparency first — built for students with zero hidden tracking.</small>
              </div>
            </div>
            <p>
              If you have any questions about this policy, local browser storage, or how your data is handled on DIUSync, reach out to us directly.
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
