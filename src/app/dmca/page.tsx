"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Scale,
  CheckCircle2,
  FileText,
  Clock,
  Mail,
  Info,
  FileCheck,
  AlertTriangle,
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "@/app/privacy/privacy.css";

const TOC_LINKS = [
  { id: "sum", label: "Summary at a glance" },
  { id: "s1", label: "1. Overview & academic fair use" },
  { id: "s2", label: "2. Publicly sourced scheduling data" },
  { id: "s3", label: "3. Filing a DMCA takedown notice" },
  { id: "s4", label: "4. Required notice information" },
  { id: "s5", label: "5. Counter-notification process" },
  { id: "s6", label: "6. Designated copyright agent" },
];

export default function DmcaPolicyPage() {
  useTrackVisit();
  const [activeId, setActiveId] = useState<string>("sum");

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

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="privacy-page flex-1 w-full">
        <div className="w">
          {/* ============================================================== */}
          {/* HERO SECTION                                                   */}
          {/* ============================================================== */}
          <div className="ph">
            <span className="ey">
              <Scale className="i" strokeWidth={1.7} />
              Intellectual property &amp; copyright
            </span>
            <h1>DMCA &amp; copyright policy</h1>
            <p>
              DIUSync respects intellectual property rights and adheres strictly to the Digital Millennium Copyright Act. We provide expedited takedown procedures for verified rights holders.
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
                  <FileText className="i" strokeWidth={1.7} />
                </span>
                <h3>Non-commercial fair use</h3>
                <p>
                  Past questions and routine outlines are aggregated strictly for non-profit student revision and study aid.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <Clock className="i" strokeWidth={1.7} />
                </span>
                <h3>24–48h prompt turnaround</h3>
                <p>
                  Verified copyright takedown notices are processed and disabled from public access within 24 to 48 hours.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <Mail className="i" strokeWidth={1.7} />
                </span>
                <h3>Dedicated copyright agent</h3>
                <p>
                  Send formal notices directly to our designated DMCA agent email for immediate investigation and resolution.
                </p>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* DOCUMENT BODY WITH STICKY TABLE OF CONTENTS                    */}
          {/* ============================================================== */}
          <div className="dl doc-dl">
            <nav className="toc" aria-label="DMCA policy contents">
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
                    <Scale className="i" strokeWidth={1.7} />
                  </span>
                  1. Overview &amp; academic fair use
                </div>
                <p>
                  DIUSync is an independent, non-commercial student utility developed to organize class schedules, university bus routes, and past examination papers for Daffodil International University students.
                </p>
                <p>
                  Materials accessible through our platform—such as past semester question papers, course syllabus outlines, and transport notices—are shared by student contributors or referenced from publicly posted departmental circulars. These materials are archived strictly for <b>transformative, non-commercial educational review and exam preparation</b> under the Fair Use doctrine (17 U.S.C. § 107 and corresponding international copyright standards).
                </p>
                <p>
                  DIUSync never sells past papers, charges paywalls for academic resources, or claims proprietary ownership over university-authored examination questions.
                </p>
              </section>

              {/* SECTION 2 */}
              <section className="sx" id="s2">
                <div className="sh2">
                  <span className="ic">
                    <Info className="i" strokeWidth={1.7} />
                  </span>
                  2. Publicly sourced scheduling data
                </div>
                <p>
                  Class routines, room allocations, teacher initial directories, and transport itineraries are aggregated from publicly circulated PDF notices published on university noticeboards and social channels.
                </p>
                <div className="co">
                  <Info className="i" strokeWidth={1.7} />
                  <span>
                    <b>Notice to copyright holders:</b> If you are an educator, course coordinator, or institutional rights owner and believe any uploaded past exam sheet, slide, or document infringes upon your copyright, please follow our expedited notice procedure below.
                  </span>
                </div>
              </section>

              {/* SECTION 3 */}
              <section className="sx" id="s3">
                <div className="sh2">
                  <span className="ic">
                    <FileCheck className="i" strokeWidth={1.7} />
                  </span>
                  3. Filing a DMCA takedown notice
                </div>
                <p>
                  To submit a legally valid DMCA notice, please send a written communication to our designated copyright agent containing the specific details outlined in Section 4 below.
                </p>
                <p>
                  Upon receiving a compliant notice, our maintainers will promptly investigate, remove or disable access to the contested material, and notify the uploading party if applicable.
                </p>
              </section>

              {/* SECTION 4 */}
              <section className="sx" id="s4">
                <div className="sh2">
                  <span className="ic">
                    <CheckCircle2 className="i" strokeWidth={1.7} />
                  </span>
                  4. Required notice information
                </div>
                <p>Your notification must contain all of the following elements to be actionable:</p>
                <ul className="bl">
                  <li>
                    <b>Identification of the copyrighted work:</b> A clear description or citation of the copyrighted material claimed to have been infringed (e.g., examination question sheet, course syllabus, or lecture slide).
                  </li>
                  <li>
                    <b>Specific location URL:</b> The exact web link on DIUSync where the alleged material is hosted (e.g., <code>https://diusync.com/questionbank/...</code>).
                  </li>
                  <li>
                    <b>Contact information:</b> Your full legal name, institutional title or department affiliation, telephone number, and valid email address.
                  </li>
                  <li>
                    <b>Good-faith statement:</b> A statement that you have a good-faith belief that use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.
                  </li>
                  <li>
                    <b>Perjury declaration:</b> A statement, under penalty of perjury, that the information in your notification is accurate and that you are the copyright owner or authorized to act on the owner&apos;s behalf.
                  </li>
                  <li>
                    <b>Signature:</b> A physical or electronic signature of the copyright owner or authorized legal representative.
                  </li>
                </ul>
              </section>

              {/* SECTION 5 */}
              <section className="sx" id="s5">
                <div className="sh2">
                  <span className="ic">
                    <Clock className="i" strokeWidth={1.7} />
                  </span>
                  5. Counter-notification process
                </div>
                <p>
                  If a student contributor believes that material they shared was removed by error or misidentification (e.g., the material is public domain or explicitly licensed for open student distribution), they may submit a counter-notice.
                </p>
                <p>
                  The counter-notice must state the user&apos;s contact details, identify the removed material and its previous location, provide a statement under penalty of perjury agreeing to resolve any dispute, and include an electronic signature.
                </p>
              </section>

              {/* SECTION 6 */}
              <section className="sx" id="s6">
                <div className="sh2">
                  <span className="ic">
                    <Mail className="i" strokeWidth={1.7} />
                  </span>
                  6. Designated copyright agent
                </div>
                <p>
                  All formal copyright inquiries and DMCA takedown notices should be directed to our designated compliance contact:
                </p>
                <div className="bt">
                  <a className="btn p" href="mailto:diusync@gmail.com?subject=DMCA%20Takedown%20Notice%20-%20DIUSync">
                    <Mail className="i" strokeWidth={1.7} />
                    Submit DMCA notice
                  </a>
                  <Link className="btn" href="/contact">
                    General contact page
                  </Link>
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
