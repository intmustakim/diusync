"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Scale,
  CheckCircle2,
  FileText,
  Info,
  Clock,
  Code2,
  ShieldAlert,
  Mail,
  Search,
  ArrowRight,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "@/app/privacy/privacy.css";

interface TermSectionMeta {
  id: string;
  title: string;
  color: string;
  searchText: string;
}

const TERM_SECTIONS: TermSectionMeta[] = [
  {
    id: "s1",
    title: "Acceptance of terms",
    color: "#2563eb",
    searchText: "acceptance terms visiting browsing installing interacting diusync.com agreement",
  },
  {
    id: "s2",
    title: "Unofficial platform disclaimer",
    color: "#7c3aed",
    searchText: "unofficial student-led open source project daffodil international university administration studentportal.diu.edu.bd notice",
  },
  {
    id: "s3",
    title: "Acceptable use policy",
    color: "#16a34a",
    searchText: "acceptable use personal academic routine vacant rooms cgpa automated scraping ddos respect community contributors",
  },
  {
    id: "s4",
    title: "Accuracy of routine data",
    color: "#d97706",
    searchText: "accuracy routine data department pdfs spreadsheets schedule changes cr batch course teacher",
  },
  {
    id: "s5",
    title: "Intellectual property & open source",
    color: "#0d9488",
    searchText: "intellectual property open source codebase ui architecture parsing engine fair educational nominative use",
  },
  {
    id: "s6",
    title: "Limitation of liability",
    color: "#e11d48",
    searchText: "limitation liability as is warranties developers contributors maintainers damages",
  },
  {
    id: "s7",
    title: "Questions & contact",
    color: "#db2777",
    searchText: "questions contact terms report concern contact@diusync.com",
  },
];

export default function TermsPage() {
  useTrackVisit();
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string>("");
  const tocRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const visibleSections = useMemo(() => {
    const s = query.trim().toLowerCase();
    if (!s) return TERM_SECTIONS.map((item, idx) => ({ item, idx }));
    return TERM_SECTIONS.map((item, idx) => ({ item, idx })).filter(({ item }) =>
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

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="privacy-page flex-1 w-full pb-16">
        <div className="w">
          {/* HERO */}
          <div className="ab-h">
            <span className="ab-ey">
              <i />
              Platform agreement &amp; rules
            </span>
            <h1>
              Terms <mark>of service.</mark>
            </h1>
            <p className="ab-ld">
              Please read these Terms carefully before using DIUSync. By accessing our routine search engine, question bank, or student utilities, you agree to comply with these terms.
            </p>
            <div className="ab-meta">
              Last updated: October 2026 · Applies to diusync.com
            </div>
            <div className="ab-cta">
              <a className="ab-b p" href="#guide">
                Read all terms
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
              Key principles governing fair usage across all DIUSync tools.
            </p>
            <div className="ab-ft">
              <div className="ab-f" style={{ "--k": "#2563eb" } as React.CSSProperties}>
                <span className="ic">
                  <CheckCircle2 className="i" strokeWidth={1.7} />
                </span>
                <h3>Unofficial academic utility</h3>
                <p>
                  DIUSync is an independent, student-operated platform designed solely for educational scheduling assistance.
                </p>
              </div>
              <div className="ab-f" style={{ "--k": "#16a34a" } as React.CSSProperties}>
                <span className="ic">
                  <Scale className="i" strokeWidth={1.7} />
                </span>
                <h3>Fair campus usage</h3>
                <p>
                  Use the platform responsibly for personal academic routine tracking without automated abuse or disruptive activity.
                </p>
              </div>
              <div className="ab-f" style={{ "--k": "#7c3aed" } as React.CSSProperties}>
                <span className="ic">
                  <FileText className="i" strokeWidth={1.7} />
                </span>
                <h3>Verified public schedules</h3>
                <p>
                  All routines are cross-referenced from publicly published university documents and verified by student volunteers.
                </p>
              </div>
            </div>
          </div>

          {/* TERMS BODY WITH SEARCH + STICKY TOC */}
          <div className="ab-sec ab-sh" id="guide">
            <span className="ab-ey">
              <Scale className="i" strokeWidth={1.7} />
              Full documentation
            </span>
            <h2>Platform agreement details</h2>
            <p>
              Search or jump directly to any clause using the index below.
            </p>

            <div className="ab-gd">
              <label className="ab-sr">
                <Search className="i" strokeWidth={1.7} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search terms, e.g. liability or accuracy"
                  aria-label="Search terms of service"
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
                    Try a different keyword, like acceptable use, disclaimer, or liability.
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
                              <CheckCircle2 className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>CLAUSE {stepNum}</small>
                              <h3>1. Acceptance of terms</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              By visiting, browsing, installing, or interacting with <b>diusync.com</b> (&ldquo;DIUSync&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;), you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
                            </p>
                            <p>
                              If you do not agree with any part of these terms, you should discontinue use of the platform. These terms apply to all visitors, registered users, class representatives, and faculty members who access our utilities.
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
                              <Info className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>CLAUSE {stepNum}</small>
                              <h3>2. Unofficial platform disclaimer</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              DIUSync is an independent student-led open source project. It is not owned, funded, operated, or officially endorsed by the Daffodil International University (DIU) central administration.
                            </p>
                            <div className="ab-gl">
                              <b className="badge">Notice</b>
                              <span>
                                For official institutional policies, grading records, course registrations, and financial clearances, always consult the official university portal (<a className="u" href="https://studentportal.diu.edu.bd" target="_blank" rel="noopener noreferrer">studentportal.diu.edu.bd</a>) or your respective department head.
                              </span>
                            </div>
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
                              <Scale className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>CLAUSE {stepNum}</small>
                              <h3>3. Acceptable use policy</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              We provide DIUSync to make university life simpler. In return, you agree to use our services ethically:
                            </p>
                            <ul>
                              <li>
                                <span>
                                  <b>Personal academic use:</b> You may use DIUSync to check class times, find vacant rooms, review teacher contacts, and compute semester CGPA.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>No automated scraping or DDoS:</b> You agree not to execute automated scrapers, flood our Firebase or API servers with requests, or attempt to disable the platform.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Respect community contributors:</b> When contacting student volunteers, class representatives, or faculty through our directories, maintain polite, professional conduct.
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
                              <Clock className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>CLAUSE {stepNum}</small>
                              <h3>4. Accuracy of routine data</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              We strive for 100% accuracy by parsing routines directly from official department PDFs and spreadsheets. However, department heads, course coordinators, and faculty may change classroom assignments, merge sections, or reschedule periods on short notice.
                            </p>
                            <p>
                              DIUSync is provided as a convenience schedule aggregator. We cannot be held liable for missed classes, delayed attendance marks, or exam scheduling misunderstandings. Always verify sudden routine announcements with your batch CR or course teacher.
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
                              <Code2 className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>CLAUSE {stepNum}</small>
                              <h3>5. Intellectual property &amp; open source</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              The DIUSync codebase, UI architecture, parsing engine, and design elements are created by student engineers. The project is proudly developed transparently for the campus community.
                            </p>
                            <p>
                              Course codes, curriculum names, teacher designations, and campus trademarks belong to their respective university authorities and are referenced strictly under fair educational nominative use.
                            </p>
                          </div>
                        </article>
                      );
                    }

                    if (item.id === "s6") {
                      return (
                        <article
                          key="s6"
                          id="s6"
                          className={`ab-s ${isOn ? "on" : ""}`}
                          style={{ "--k": item.color } as React.CSSProperties}
                        >
                          <div className="ab-st">
                            <span className="ic">
                              <ShieldAlert className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>CLAUSE {stepNum}</small>
                              <h3>6. Limitation of liability</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              DIUSync is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind, whether express or implied. To the maximum extent permitted by applicable law, the developers, contributors, and student maintainers shall not be liable for any direct, indirect, incidental, or consequential damages resulting from your use of or inability to use the platform.
                            </p>
                          </div>
                        </article>
                      );
                    }

                    return (
                      <article
                        key="s7"
                        id="s7"
                        className={`ab-s ${isOn ? "on" : ""}`}
                        style={{ "--k": item.color } as React.CSSProperties}
                      >
                        <div className="ab-st">
                          <span className="ic">
                            <Mail className="i" strokeWidth={1.7} />
                          </span>
                          <div>
                            <small>CLAUSE {stepNum}</small>
                            <h3>7. Questions &amp; contact</h3>
                          </div>
                        </div>
                        <div className="ab-body">
                          <p>
                            If you have questions regarding these Terms or wish to report a concern, please get in touch:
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
                <Scale className="i" strokeWidth={1.7} />
              </span>
              <div>
                <h2>Questions about these terms?</h2>
                <small>Student-run open infrastructure for Daffodil International University.</small>
              </div>
            </div>
            <p>
              If you have questions regarding these Terms of Service or wish to report a concern, please get in touch with our maintainers.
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
