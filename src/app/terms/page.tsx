"use client";

import { useState, useEffect } from "react";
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
} from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "@/app/privacy/privacy.css";

const TOC_LINKS = [
  { id: "sum", label: "Summary at a glance" },
  { id: "s1", label: "1. Acceptance of terms" },
  { id: "s2", label: "2. Unofficial platform disclaimer" },
  { id: "s3", label: "3. Acceptable use policy" },
  { id: "s4", label: "4. Accuracy of routine data" },
  { id: "s5", label: "5. Intellectual property & open source" },
  { id: "s6", label: "6. Limitation of liability" },
  { id: "s7", label: "7. Questions & contact" },
];

export default function TermsPage() {
  useTrackVisit();
  const [activeId, setActiveId] = useState<string>("sum");

  useEffect(() => {
    const sectionIds = ["sum", "s1", "s2", "s3", "s4", "s5", "s6", "s7"];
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
              Platform agreement &amp; rules
            </span>
            <h1>Terms of service</h1>
            <p>
              Please read these Terms carefully before using DIUSync. By accessing our routine search engine, question bank, or student utilities, you agree to comply with these terms.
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
                  <CheckCircle2 className="i" strokeWidth={1.7} />
                </span>
                <h3>Unofficial academic utility</h3>
                <p>
                  DIUSync is an independent, student-operated platform designed solely for educational scheduling assistance.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <Scale className="i" strokeWidth={1.7} />
                </span>
                <h3>Fair campus usage</h3>
                <p>
                  Use the platform responsibly for personal academic routine tracking without automated abuse or disruptive activity.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <FileText className="i" strokeWidth={1.7} />
                </span>
                <h3>Verified public schedules</h3>
                <p>
                  All routines are cross-referenced from publicly published university documents and verified by student volunteers.
                </p>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* DOCUMENT BODY WITH STICKY TABLE OF CONTENTS                    */}
          {/* ============================================================== */}
          <div className="dl doc-dl">
            <nav className="toc" aria-label="Terms contents">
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
                    <CheckCircle2 className="i" strokeWidth={1.7} />
                  </span>
                  1. Acceptance of terms
                </div>
                <p>
                  By visiting, browsing, installing, or interacting with <b>diusync.com</b> (“DIUSync”, “we”, “our”), you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
                </p>
                <p>
                  If you do not agree with any part of these terms, you should discontinue use of the platform. These terms apply to all visitors, registered users, class representatives, and faculty members who access our utilities.
                </p>
              </section>

              {/* SECTION 2 */}
              <section className="sx" id="s2">
                <div className="sh2">
                  <span className="ic">
                    <Info className="i" strokeWidth={1.7} />
                  </span>
                  2. Unofficial platform disclaimer
                </div>
                <p>
                  DIUSync is an independent student-led open source project. It is not owned, funded, operated, or officially endorsed by the Daffodil International University (DIU) central administration.
                </p>
                <div className="co">
                  <Info className="i" strokeWidth={1.7} />
                  <span>
                    <b>Important notice:</b> For official institutional policies, grading records, course registrations, and financial clearances, always consult the official university portal (<a className="u" href="https://studentportal.diu.edu.bd" target="_blank" rel="noopener noreferrer">studentportal.diu.edu.bd</a>) or your respective department head.
                  </span>
                </div>
              </section>

              {/* SECTION 3 */}
              <section className="sx" id="s3">
                <div className="sh2">
                  <span className="ic">
                    <Scale className="i" strokeWidth={1.7} />
                  </span>
                  3. Acceptable use policy
                </div>
                <p>We provide DIUSync to make university life simpler. In return, you agree to use our services ethically:</p>
                <ul className="bl">
                  <li>
                    <b>Personal academic use:</b> You may use DIUSync to check class times, find vacant rooms, review teacher contacts, and compute semester CGPA.
                  </li>
                  <li>
                    <b>No automated scraping or DDoS:</b> You agree not to execute automated scrapers, flood our Firebase or API servers with requests, or attempt to disable the platform.
                  </li>
                  <li>
                    <b>Respect community contributors:</b> When contacting student volunteers, class representatives, or faculty through our directories, maintain polite, professional conduct.
                  </li>
                </ul>
              </section>

              {/* SECTION 4 */}
              <section className="sx" id="s4">
                <div className="sh2">
                  <span className="ic">
                    <Clock className="i" strokeWidth={1.7} />
                  </span>
                  4. Accuracy of routine data
                </div>
                <p>
                  We strive for 100% accuracy by parsing routines directly from official department PDFs and spreadsheets. However, department heads, course coordinators, and faculty may change classroom assignments, merge sections, or reschedule periods on short notice.
                </p>
                <p>
                  DIUSync is provided as a convenience schedule aggregator. We cannot be held liable for missed classes, delayed attendance marks, or exam scheduling misunderstandings. Always verify sudden routine announcements with your batch CR or course teacher.
                </p>
              </section>

              {/* SECTION 5 */}
              <section className="sx" id="s5">
                <div className="sh2">
                  <span className="ic">
                    <Code2 className="i" strokeWidth={1.7} />
                  </span>
                  5. Intellectual property &amp; open source
                </div>
                <p>
                  The DIUSync codebase, UI architecture, parsing engine, and design elements are created by student engineers. The project is proudly developed transparently for the campus community.
                </p>
                <p>
                  Course codes, curriculum names, teacher designations, and campus trademarks belong to their respective university authorities and are referenced strictly under fair educational nominative use.
                </p>
              </section>

              {/* SECTION 6 */}
              <section className="sx" id="s6">
                <div className="sh2">
                  <span className="ic">
                    <ShieldAlert className="i" strokeWidth={1.7} />
                  </span>
                  6. Limitation of liability
                </div>
                <p>
                  DIUSync is provided on an “as is” and “as available” basis without warranties of any kind, whether express or implied. To the maximum extent permitted by applicable law, the developers, contributors, and student maintainers shall not be liable for any direct, indirect, incidental, or consequential damages resulting from your use of or inability to use the platform.
                </p>
              </section>

              {/* SECTION 7 */}
              <section className="sx" id="s7">
                <div className="sh2">
                  <span className="ic">
                    <Mail className="i" strokeWidth={1.7} />
                  </span>
                  7. Questions &amp; contact
                </div>
                <p>If you have questions regarding these Terms or wish to report a concern, please get in touch:</p>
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
