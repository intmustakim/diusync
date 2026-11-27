"use client";

import Link from "next/link";
import {
  Zap,
  Search,
  CalendarClock,
  Bus,
  DoorClosed,
  Calculator,
  GraduationCap,
  ShieldCheck,
  Plus,
} from "lucide-react";

interface FAQItem {
  category: string;
  question: string;
  answer: string;
  linkText?: string;
  linkHref?: string;
  icon: typeof Zap;
}

const FAQS: FAQItem[] = [
  {
    category: "Routine engine",
    question: "How does DIU Sync fetch and update class routines?",
    answer:
      "Whenever department coordination teams release updated schedule spreadsheets (Excel/PDF), our engine analyzes each cell, normalizes teacher initials (e.g. SD, AAN, MMR), extracts classroom numbers, and cross-references schedule conflicts. Updates reflect on DIU Sync within minutes of publication.",
    linkText: "Browse batches & departments",
    linkHref: "/batches",
    icon: Zap,
  },
  {
    category: "Instant search",
    question: "How do I find my batch and section routine in seconds?",
    answer:
      "Search by batch number (e.g. 48), section (e.g. 48_K) or teacher abbreviation. Once you view your routine, click the bookmark icon to save it to My Routine in your browser's local storage. From then on, your routine loads instantly with one click.",
    linkText: "Open my saved routine",
    linkHref: "/routine/my-routine",
    icon: Search,
  },
  {
    category: "Routine matcher",
    question: "How do I find common free slots using the Routine Matcher?",
    answer:
      "The Routine Matcher lets you compare schedules across multiple sections or faculty members. It generates an interactive 7-day heatmap highlighting common free hours for group study, lab work and meetings.",
    linkText: "Open Routine Matcher",
    linkHref: "/routine-matcher",
    icon: CalendarClock,
  },
  {
    category: "Campus transit",
    question: "How do I check DIU bus routes and campus shuttle schedules?",
    answer:
      "Open Transport Schedules to see every route, departure time, stoppage location, and transport officer contacts across Dhaka.",
    linkText: "View bus schedules",
    linkHref: "/transport",
    icon: Bus,
  },
  {
    category: "Campus life",
    question: "How does the Empty Classroom Finder work during breaks?",
    answer:
      "It checks the live routine across all departments and lists rooms and labs with no class in the current slot for quiet self-study or group discussion.",
    linkText: "Find empty classrooms",
    linkHref: "/empty-rooms",
    icon: DoorClosed,
  },
  {
    category: "Academic tracking",
    question: "How does the DIU CGPA & SGPA Calculator work?",
    answer:
      "Enter course grades and credits on the official DIU 4.00 scale to calculate semester SGPA, cumulative CGPA, and target honors projections.",
    linkText: "Calculate your CGPA",
    linkHref: "/cgpa",
    icon: Calculator,
  },
  {
    category: "Student initiative",
    question: "Is DIUSync officially affiliated with Daffodil International University?",
    answer:
      "No. DIU Sync is an independent, non-profit community project built by students to make schedules fast and accessible on any device.",
    linkText: "Learn about the project",
    linkHref: "/about",
    icon: GraduationCap,
  },
  {
    category: "Ads & privacy",
    question: "How does DIUSync protect student privacy and why are ads shown?",
    answer:
      "Your saved routine stays strictly in your browser's local storage. Non-intrusive advertisements help cover server hosting and parser maintenance costs.",
    linkText: "Read privacy policy",
    linkHref: "/privacy-policy",
    icon: ShieldCheck,
  },
];

export function AcademicFaqSection() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": FAQS.map((faq) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": `${faq.answer} ${faq.linkText ? `Visit ${faq.linkHref}` : ""}`,
      },
    })),
  };

  return (
    <section id="faq">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <div className="w fq">
        <div className="hd">
          <div>
            <h2>Frequently asked questions</h2>
            <p>
              Everything you need to know about DIU Sync routines, campus transport and student utilities.
            </p>
          </div>
        </div>

        <div className="qs" id="qs">
          {FAQS.map((faq, index) => {
            const Icon = faq.icon;
            return (
              <details key={faq.category} name="faq" open={index === 0}>
                <summary>
                  <span className="fi">
                    <Icon className="i" strokeWidth={1.7} />
                  </span>
                  <span className="tx">
                    <small>{faq.category}</small>
                    {faq.question}
                  </span>
                  <span className="pl">
                    <Plus className="i" strokeWidth={1.7} />
                  </span>
                </summary>
                <div className="an">
                  {faq.answer}
                  {faq.linkHref && (
                    <>
                      <br />
                      <Link className="u" href={faq.linkHref}>
                        {faq.linkText}
                      </Link>
                    </>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </div>
    </section>
  );
}
