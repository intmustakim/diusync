"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  HelpCircle,
  Sparkles,
  BookOpen,
  CalendarClock,
  Bus,
  Search,
  ShieldCheck,
  Calculator,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

interface FAQItem {
  id: string;
  question: string;
  shortAnswer: string;
  fullAnswer: string;
  badge: string;
  linkText?: string;
  linkHref?: string;
}

const FAQS: FAQItem[] = [
  {
    id: "routine-fetch",
    badge: "Deterministic Engine",
    question: "How does DIUSync fetch and update DIU class routines?",
    shortAnswer:
      "Our deterministic parsing engine algorithmically reads official university schedule spreadsheets, verifying times, teacher initials, and rooms before live deployment.",
    fullAnswer:
      "Whenever department coordination teams release updated schedule spreadsheets (Excel/PDF), our deterministic routine engine analyzes each cell, normalizes teacher initials (e.g., SD, AAN, MMR), extracts classroom numbers, and cross-references schedule conflicts. Updates reflect on DIUSync within minutes of publication.",
    linkText: "Browse Batches & Departments",
    linkHref: "/batches",
  },
  {
    id: "quick-search",
    badge: "Instant Search",
    question: "How do I find my specific batch and section routine in seconds?",
    shortAnswer:
      "Simply type your batch number (e.g., 48, 49, 62) or teacher initial in the search bar on the homepage.",
    fullAnswer:
      "You can search by batch number (e.g. '48'), section identifier (e.g. '48_K'), or teacher abbreviation. Once you view your routine, click the Bookmark icon or 'Save to My Routine' to save your schedule directly in your browser's local storage. From then on, your routine loads instantly with zero clicks.",
    linkText: "My Saved Routine",
    linkHref: "/routine/my-routine",
  },
  {
    id: "question-bank",
    badge: "Past Exam Papers",
    question: "What is the DIU Question Bank and which semesters are covered?",
    shortAnswer:
      "A comprehensive student archive containing past Midterm, Final, and Quiz questions across CSE, SWE, EEE, and all university departments.",
    fullAnswer:
      "The DIU Question Bank is an organized repository of previous semester examination papers contributed by high-achieving students and class representatives (CRs). Questions are categorized by course code, department, semester (Spring, Summer, Fall), and exam tier (Midterm / Final) to help students revise effectively.",
    linkText: "Open DIU Question Bank",
    linkHref: "/questionbank",
  },
  {
    id: "bus-schedule",
    badge: "Campus Transit",
    question: "How do I check DIU bus routes and campus shuttle schedules?",
    shortAnswer:
      "Access the DIU Transport portal for live morning departures, evening returns, and bus route stoppages across Dhaka.",
    fullAnswer:
      "Our transport section provides complete timetables for DIU student buses connecting Ashulia Smart City Campus with Uttara, Mirpur, Dhanmondi, Motijheel, and Gazipur. We display departure slots, return trips, route maps, and transport officer hotlines.",
    linkText: "Check Bus Timetables",
    linkHref: "/transport",
  },
  {
    id: "empty-rooms",
    badge: "Campus Life",
    question: "How does the Empty Classroom Finder work during breaks?",
    shortAnswer:
      "It cross-references every department's live schedules in real time to locate vacant classrooms and laboratories for study groups.",
    fullAnswer:
      "Need a quiet space for team discussions, club meetings, or project coding? The Empty Room Finder checks all classroom bookings across all departmental routines for the current time slot and shows available rooms campus-wide.",
    linkText: "Find Empty Classrooms",
    linkHref: "/empty-rooms",
  },
  {
    id: "cgpa-calculator",
    badge: "Academic Tracking",
    question: "How does the DIU CGPA & SGPA Calculator work?",
    shortAnswer:
      "It calculates your Grade Point Average based on official DIU credit weighting and grading scales (4.00 max).",
    fullAnswer:
      "The CGPA module follows Daffodil International University's official credit system (A+, A, A-, B+, B, B-, C+, C, D, F). You can calculate individual semester SGPA or aggregate cumulative CGPA, forecast required target grades, and export calculation summaries.",
    linkText: "Calculate Your CGPA",
    linkHref: "/cgpa",
  },
  {
    id: "platform-affiliation",
    badge: "Student Initiative",
    question: "Is DIUSync officially affiliated with Daffodil International University?",
    shortAnswer:
      "DIUSync is an independent, non-profit community project built by engineering students, not an official administrative service.",
    fullAnswer:
      "DIUSync was conceived, designed, and maintained entirely by university students to solve the daily frustration of opening massive PDF routines on mobile phones. All routines are converted from publicly distributed documents under academic fair use. For official administrative notices and grade transcripts, students should refer to the university's official student portal.",
    linkText: "Learn About the Project",
    linkHref: "/about",
  },
  {
    id: "ads-and-privacy",
    badge: "AdSense & Privacy",
    question: "How does DIUSync protect student privacy and why are ads shown?",
    shortAnswer:
      "We store your routine selections locally on your device without tracking personal data. Non-intrusive ads help fund server and parsing costs.",
    fullAnswer:
      "DIUSync does not require student login to view class schedules. Your selected batch and routine theme stay strictly within your browser's localStorage. To keep the service 100% free and cover cloud hosting and real-time database servers, we display compliant, non-intrusive Google AdSense advertisements.",
    linkText: "Read Privacy Policy",
    linkHref: "/privacy",
  },
];

export function AcademicFaqSection() {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    "routine-fetch": true,
  });

  const toggle = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Structured Data (Schema.org FAQPage) for Google Search Rich Snippets & AdSense Review
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": FAQS.map((faq) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": `${faq.shortAnswer} ${faq.fullAnswer}`,
      },
    })),
  };

  return (
    <section className="relative mx-auto max-w-6xl px-4 py-16 sm:py-24 border-t border-border/60">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider mb-4 border border-primary/20 shadow-xs">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Academic Knowledge Base & FAQs</span>
        </div>
        <h2 className="text-2xl xs:text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          Frequently Asked Questions & Platform Guide
        </h2>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
          Everything you need to know about DIUSync routines, question bank archives, campus bus transit schedules, and academic fair use policies.
        </p>
      </div>

      {/* Accordion Grid: 1 column on mobile, 2 columns on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-start max-w-6xl mx-auto">
        {FAQS.map((faq, index) => {
          const isOpen = Boolean(openIds[faq.id]);
          return (
            <motion.div
              key={faq.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.04 }}
              className={`rounded-2xl border transition-all duration-200 overflow-hidden h-fit ${
                isOpen
                  ? "bg-card border-primary/40 shadow-sm"
                  : "bg-card/60 border-border/60 hover:border-border hover:bg-card/90"
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(faq.id)}
                className="w-full p-4 sm:p-5 text-left flex items-start justify-between gap-4 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-expanded={isOpen}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                      {faq.badge}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground tracking-tight pt-0.5">
                    {faq.question}
                  </h3>
                  {!isOpen && (
                    <p className="text-xs text-muted-foreground line-clamp-1 pt-0.5">
                      {faq.shortAnswer}
                    </p>
                  )}
                </div>
                <div
                  className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 ${
                    isOpen
                      ? "bg-primary text-primary-foreground border-primary rotate-180"
                      : "bg-secondary text-muted-foreground border-border/80"
                  }`}
                >
                  <ChevronDown className="h-4 w-4" />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-5 sm:px-5 sm:pb-6 pt-1 border-t border-border/40 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-3">
                      <p>{faq.fullAnswer}</p>
                      {faq.linkText && faq.linkHref && (
                        <div className="pt-1">
                          <Link
                            href={faq.linkHref}
                            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline text-xs"
                          >
                            <span>{faq.linkText}</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Knowledge Callout */}
      <div className="mt-12 sm:mt-16 p-6 sm:p-8 rounded-3xl border border-border/80 bg-gradient-to-br from-secondary/50 via-card to-card text-center max-w-4xl mx-auto shadow-xs space-y-3">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 mx-auto">
          <HelpCircle className="h-5 w-5" />
        </div>
        <h4 className="text-base sm:text-lg font-bold text-foreground">
          Have a Question Not Listed Here?
        </h4>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto">
          Our student maintainers are continuously improving routine parsers and question bank archives. Let us know if you find an issue or need assistance.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-all shadow-xs"
          >
            <span>Contact Maintainers</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
          <Link
            href="/feedback"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card text-foreground font-semibold text-xs hover:bg-secondary transition-all shadow-xs"
          >
            <span>Community Feedback</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
