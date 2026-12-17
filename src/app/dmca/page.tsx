"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Scale,
  CheckCircle2,
  FileText,
  Clock,
  Mail,
  Info,
  FileCheck,
  Search,
  ArrowRight,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "@/app/privacy/privacy.css";

interface DmcaSectionMeta {
  id: string;
  title: string;
  color: string;
  searchText: string;
}

const DMCA_SECTIONS: DmcaSectionMeta[] = [
  {
    id: "s1",
    title: "Overview & academic fair use",
    color: "#2563eb",
    searchText: "overview academic fair use past papers bus routes non-commercial student utility 17 u.s.c. 107",
  },
  {
    id: "s2",
    title: "Publicly sourced scheduling data",
    color: "#7c3aed",
    searchText: "publicly sourced scheduling data room allocations noticeboards notice copyright holders",
  },
  {
    id: "s3",
    title: "Filing a DMCA takedown notice",
    color: "#16a34a",
    searchText: "filing dmca takedown notice written communication designated copyright agent investigate remove",
  },
  {
    id: "s4",
    title: "Required notice information",
    color: "#d97706",
    searchText: "required notice identification copyrighted work location url contact good-faith perjury signature",
  },
  {
    id: "s5",
    title: "Counter-notification process",
    color: "#0d9488",
    searchText: "counter-notification error misidentification public domain electronic signature",
  },
  {
    id: "s6",
    title: "Designated copyright agent",
    color: "#db2777",
    searchText: "designated copyright agent formal inquiries contact@diusync.com submit dmca notice",
  },
];

export default function DmcaPolicyPage() {
  useTrackVisit();
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string>("");
  const tocRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const visibleSections = useMemo(() => {
    const s = query.trim().toLowerCase();
    if (!s) return DMCA_SECTIONS.map((item, idx) => ({ item, idx }));
    return DMCA_SECTIONS.map((item, idx) => ({ item, idx })).filter(({ item }) =>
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
              Intellectual property &amp; copyright
            </span>
            <h1>
              DMCA &amp; <mark>copyright policy.</mark>
            </h1>
            <p className="ab-ld">
              DIUSync respects intellectual property rights and adheres strictly to the Digital Millennium Copyright Act. We provide expedited takedown procedures for verified rights holders.
            </p>
            <div className="ab-meta">
              Last updated: October 2026 · Applies to diusync.com
            </div>
            <div className="ab-cta">
              <a
                className="ab-b p"
                href="mailto:contact@diusync.com?subject=DMCA%20Takedown%20Notice%20-%20DIUSync"
              >
                <Mail className="i" strokeWidth={1.7} />
                Submit DMCA notice
              </a>
              <a className="ab-b" href="#guide">
                Read policy procedure
              </a>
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
              Our commitment to educational fair use and rapid rights-holder resolution.
            </p>
            <div className="ab-ft">
              <div className="ab-f" style={{ "--k": "#2563eb" } as React.CSSProperties}>
                <span className="ic">
                  <FileText className="i" strokeWidth={1.7} />
                </span>
                <h3>Non-commercial fair use</h3>
                <p>
                  Past questions and routine outlines are aggregated strictly for non-profit student revision and study aid.
                </p>
              </div>
              <div className="ab-f" style={{ "--k": "#16a34a" } as React.CSSProperties}>
                <span className="ic">
                  <Clock className="i" strokeWidth={1.7} />
                </span>
                <h3>24–48h prompt turnaround</h3>
                <p>
                  Verified copyright takedown notices are processed and disabled from public access within 24 to 48 hours.
                </p>
              </div>
              <div className="ab-f" style={{ "--k": "#7c3aed" } as React.CSSProperties}>
                <span className="ic">
                  <Mail className="i" strokeWidth={1.7} />
                </span>
                <h3>Dedicated copyright agent</h3>
                <p>
                  Send formal notices directly to our designated DMCA agent email for immediate investigation and resolution.
                </p>
              </div>
            </div>
          </div>

          {/* POLICY SECTIONS WITH SEARCH + STICKY TOC */}
          <div className="ab-sec ab-sh" id="guide">
            <span className="ab-ey">
              <Scale className="i" strokeWidth={1.7} />
              Compliance procedure
            </span>
            <h2>Copyright &amp; takedown rules</h2>
            <p>
              Review our academic fair use scope, required takedown elements, and counter-notice steps below.
            </p>

            <div className="ab-gd">
              <label className="ab-sr">
                <Search className="i" strokeWidth={1.7} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search DMCA policy, e.g. fair use or takedown"
                  aria-label="Search DMCA policy"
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
                    Try a different keyword, like fair use, takedown, or counter-notice.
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
                              <Scale className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>1. Overview &amp; academic fair use</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              DIUSync is an independent, non-commercial student utility developed to organize class schedules, university bus routes, and past examination papers for Daffodil International University students.
                            </p>
                            <p>
                              Materials accessible through our platform—such as past semester question papers, course syllabus outlines, and transport notices—are shared by student contributors or referenced from publicly posted departmental circulars. These materials are archived strictly for <b>transformative, non-commercial educational review and exam preparation</b> under the Fair Use doctrine (17 U.S.C. § 107 and corresponding international copyright standards).
                            </p>
                            <p>
                              DIUSync never sells past papers, charges paywalls for academic resources, or claims proprietary ownership over university-authored examination questions.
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
                              <small>SECTION {stepNum}</small>
                              <h3>2. Publicly sourced scheduling data</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              Class routines, room allocations, teacher initial directories, and transport itineraries are aggregated from publicly circulated PDF notices published on university noticeboards and social channels.
                            </p>
                            <div className="ab-gl">
                              <b className="badge">Notice</b>
                              <span>
                                <b>Notice to copyright holders:</b> If you are an educator, course coordinator, or institutional rights owner and believe any uploaded past exam sheet, slide, or document infringes upon your copyright, please follow our expedited notice procedure below.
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
                              <FileCheck className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>3. Filing a DMCA takedown notice</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              To submit a legally valid DMCA notice, please send a written communication to our designated copyright agent containing the specific details outlined in Section 4 below.
                            </p>
                            <p>
                              Upon receiving a compliant notice, our maintainers will promptly investigate, remove or disable access to the contested material, and notify the uploading party if applicable.
                            </p>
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
                              <CheckCircle2 className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>4. Required notice information</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              Your notification must contain all of the following elements to be actionable:
                            </p>
                            <ul>
                              <li>
                                <span>
                                  <b>Identification of the copyrighted work:</b> A clear description or citation of the copyrighted material claimed to have been infringed (e.g., examination question sheet, course syllabus, or lecture slide).
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Specific location URL:</b> The exact web link on DIUSync where the alleged material is hosted (e.g., <code>https://www.diusync.com/questionbank/...</code>).
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Contact information:</b> Your full legal name, institutional title or department affiliation, telephone number, and valid email address.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Good-faith statement:</b> A statement that you have a good-faith belief that use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Perjury declaration:</b> A statement, under penalty of perjury, that the information in your notification is accurate and that you are the copyright owner or authorized to act on the owner&apos;s behalf.
                                </span>
                              </li>
                              <li>
                                <span>
                                  <b>Signature:</b> A physical or electronic signature of the copyright owner or authorized legal representative.
                                </span>
                              </li>
                            </ul>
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
                              <Clock className="i" strokeWidth={1.7} />
                            </span>
                            <div>
                              <small>SECTION {stepNum}</small>
                              <h3>5. Counter-notification process</h3>
                            </div>
                          </div>
                          <div className="ab-body">
                            <p>
                              If a student contributor believes that material they shared was removed by error or misidentification (e.g., the material is public domain or explicitly licensed for open student distribution), they may submit a counter-notice.
                            </p>
                            <p>
                              The counter-notice must state the user&apos;s contact details, identify the removed material and its previous location, provide a statement under penalty of perjury agreeing to resolve any dispute, and include an electronic signature.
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
                            <h3>6. Designated copyright agent</h3>
                          </div>
                        </div>
                        <div className="ab-body">
                          <p>
                            All formal copyright inquiries and DMCA takedown notices should be directed to our designated compliance contact:
                          </p>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                            <a
                              className="ab-op"
                              href="mailto:contact@diusync.com?subject=DMCA%20Takedown%20Notice%20-%20DIUSync"
                            >
                              Submit DMCA notice
                              <ArrowRight className="i" strokeWidth={1.7} />
                            </a>
                            <Link className="ab-op" href="/contact">
                              General contact page
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* INVERTED COPYRIGHT AGENT CARD */}
          <div className="ab-sp">
            <div className="ab-sp-hd">
              <span className="ic">
                <FileCheck className="i" strokeWidth={1.7} />
              </span>
              <div>
                <h2>Designated copyright agent</h2>
                <small>Expedited 24–48h review for verified academic &amp; copyright claims.</small>
              </div>
            </div>
            <p>
              All formal copyright inquiries and DMCA takedown notices should be directed to our designated compliance contact for prompt removal and follow-up.
            </p>
            <div className="bt">
              <a
                className="ab-b"
                href="mailto:contact@diusync.com?subject=DMCA%20Takedown%20Notice%20-%20DIUSync"
              >
                <Mail className="i" strokeWidth={1.7} />
                Submit DMCA notice
              </a>
              <Link className="ab-b" href="/contact">
                General contact page
              </Link>
            </div>
            <span className="ab-em">contact@diusync.com</span>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
