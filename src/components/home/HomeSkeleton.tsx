"use client";

import React from "react";
import {
  Building2,
  Search,
  ArrowRight,
  ChevronDown,
  GraduationCap,
  Bookmark,
  FileText,
  Bus,
  Calculator,
  Users,
  DoorClosed,
  ArrowUpRight,
  Code2,
} from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import "@/components/home/home-v2.css";

const SERVICES = [
  {
    icon: FileText,
    title: "Hand notes",
    desc: "Study materials, lecture slides, lab reports and notes shared by DIU students.",
    tags: ["Class notes", "PDF & docs", "All departments"],
  },
  {
    icon: Bus,
    title: "Transport schedules",
    desc: "Live DIU bus routes, campus shuttle departure timings and stoppage locations.",
    tags: ["All routes", "Campus shuttle", "Timings"],
  },
  {
    icon: GraduationCap,
    title: "Faculty directory",
    desc: "Find teacher initials, designations, room numbers, emails and consultation hours.",
    tags: ["Search initials", "Room numbers", "Emails"],
  },
  {
    icon: Calculator,
    title: "CGPA calculator",
    desc: "Calculate semester GPA, predict cumulative CGPA and track your target honors marks.",
    tags: ["DIU 4.00 scale", "Target planner"],
  },
  {
    icon: Users,
    title: "CR directory",
    desc: "Connect with the Class Representatives of your batch and section for updates and notices.",
    tags: ["Section CRs", "Verified contacts", "Notices"],
  },
  {
    icon: DoorClosed,
    title: "Empty classrooms",
    desc: "Locate free classrooms and labs right now for quiet self-study or group discussion.",
    tags: ["Real-time free slots", "Campus wide"],
  },
];

const FEATURES = [
  {
    icon: Code2,
    title: "Smart parsing",
    description: "Routine documents are read, structured and verified automatically.",
  },
  {
    icon: Search,
    title: "Search any format",
    description: "Type 48K, 48-K or a teacher's initials like SD. Every format finds the right routine.",
  },
  {
    icon: Building2,
    title: "Every department",
    description: "Routines for every department, kept separate and up to date.",
  },
];

export function HomeSkeleton({
  isExam = false,
  isExamEnabled = true,
}: {
  isExam?: boolean;
  isExamEnabled?: boolean;
}) {
  const { savedRoutine, savedTeacher } = usePersonalization();

  return (
    <div
      className="w-full transition-opacity duration-300"
      aria-busy="true"
      aria-label="Loading DIU Sync Homepage"
    >
      {/* 1. HERO SECTION matching exact .hm-hero layout in home-v2.css */}
      <div className="w">
        <div className="hm-hero">
          {/* DIU Pill Badge */}
          <span className="hm-pill">
            <i />
            Daffodil International University
          </span>

          {/* Heading and Subtitle matching .hm-hero-top */}
          <div className="hm-hero-top">
            <h1>
              <span className="hm-h1-1">
                <div className="h-10 sm:h-14 md:h-16 w-4/5 max-w-[480px] rounded-2xl skeleton-box" />
              </span>
              <span className="hm-h1-2 mt-2">
                <div className="h-10 sm:h-14 md:h-16 w-3/5 max-w-[340px] rounded-2xl skeleton-box" />
              </span>
            </h1>

            <div className="hm-sub select-none">
              <div className="flex flex-col gap-2">
                <div className="h-4 w-full max-w-[320px] rounded-md skeleton-box" />
                <div className="h-4 w-4/5 max-w-[240px] rounded-md skeleton-box" />
              </div>
            </div>
          </div>

          {/* Search Box matching .hm-find and .hm-row */}
          <div className="hm-find" role="search">
            {/* Segmented Switcher */}
            {isExamEnabled && (
              <div className="seg" role="tablist">
                <div className="h-9 flex-1 rounded-[10px] bg-[var(--card)] shadow-xs flex items-center justify-center">
                  <div className="h-3.5 w-24 rounded-md skeleton-box" />
                </div>
                <div className="h-9 flex-1 rounded-[10px] flex items-center justify-center opacity-40">
                  <div className="h-3.5 w-24 rounded-md skeleton-box" />
                </div>
              </div>
            )}

            {/* Inputs Row matching .hm-row */}
            <div className="hm-row">
              {/* Department Dropdown Placeholder */}
              <div className="hm-sel">
                <div className="h-[58px] rounded-[18px] bg-[var(--sub)] border border-transparent flex items-center px-4 gap-2.5">
                  <Building2 className="w-4 h-4 text-[var(--mut)] shrink-0 opacity-40" strokeWidth={1.7} />
                  <div className="h-3.5 w-32 rounded-md skeleton-box" />
                  <ChevronDown className="w-4 h-4 text-[var(--mut)] ml-auto shrink-0 opacity-30" strokeWidth={1.7} />
                </div>
              </div>

              {/* Search Input Placeholder */}
              <div className="hm-q">
                <Search className="i opacity-40" strokeWidth={1.7} />
                <div className="h-3.5 w-44 rounded-md skeleton-box" />
              </div>

              {/* Submit Button Placeholder */}
              <div className="hm-go pointer-events-none opacity-90">
                <span className="hm-go-tx">
                  <div className="h-3.5 w-20 rounded-md bg-white/40 dark:bg-white/40 bg-black/20" />
                </span>
                <ArrowRight className="i opacity-80" strokeWidth={1.7} />
              </div>
            </div>

            {/* Quick Batch Chips matching .hm-meta and .hm-b */}
            <div className="hm-meta">
              <span className="l">Batch</span>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="hm-b flex items-center justify-center">
                  <div className="h-3 w-6 rounded skeleton-box" />
                </div>
              ))}
            </div>

            {/* Personalization Anchor (if routine saved) */}
            {savedRoutine?.batch ? (
              <div className="my pointer-events-none opacity-80">
                <GraduationCap className="i opacity-60" strokeWidth={1.7} />
                <span className="mt">
                  <small className="opacity-60">Jump to my routine</small>
                  <b>
                    Batch {savedRoutine.batch} · Section {savedRoutine.section?.replace("-", " ")}
                  </b>
                </span>
                <span className="st opacity-60">
                  <Bookmark className="i" strokeWidth={1.7} />
                  Saved in this browser
                </span>
                <ArrowRight className="i opacity-60" strokeWidth={1.7} />
              </div>
            ) : savedTeacher?.initials ? (
              <div className="my pointer-events-none opacity-80">
                <GraduationCap className="i opacity-60" strokeWidth={1.7} />
                <span className="mt">
                  <small className="opacity-60">Jump to my profile</small>
                  <b>Teacher {savedTeacher.initials}</b>
                </span>
                <span className="st opacity-60">
                  <Bookmark className="i" strokeWidth={1.7} />
                  Saved in this browser
                </span>
                <ArrowRight className="i opacity-60" strokeWidth={1.7} />
              </div>
            ) : null}
          </div>

          {/* Stats Bar matching .hm-st */}
          <div className="hm-st select-none">
            <div>
              <b className="flex items-center justify-center">
                <div className="h-10 min-[700px]:h-14 w-14 rounded-xl skeleton-box" />
              </b>
              <span>Departments</span>
            </div>
            <div>
              <b className="flex items-center justify-center">
                <div className="h-10 min-[700px]:h-14 w-16 rounded-xl skeleton-box" />
              </b>
              <span>Batches</span>
            </div>
            <div>
              <b className="flex items-center justify-center">
                <div className="h-10 min-[700px]:h-14 w-20 rounded-xl skeleton-box" />
              </b>
              <span>Sections</span>
            </div>
          </div>

          {/* Browse all batches link matching .hm-brw */}
          <div className="hm-brw">
            <div className="inline-flex items-center gap-2 pb-0.5 opacity-50">
              <div className="h-3.5 w-60 rounded skeleton-box" />
              <ArrowRight className="i" strokeWidth={1.7} />
            </div>
          </div>
        </div>
      </div>

      {/* 2. PROMOTION SECTION SKELETON matching .diu-promo-section */}
      <section className="sp diu-promo-section" aria-label="Sponsored Preview">
        <div className="w">
          <article className="ad diu-promo-card">
            <div className="ad-media diu-promo-media">
              <span className="ph diu-promo-ph skeleton-box flex items-center justify-center" aria-hidden="true">
                <div className="w-16 h-16 rounded-2xl skeleton-box opacity-30" />
              </span>
              <span className="spb diu-promo-spb">
                <i />
                <div className="h-3 w-16 rounded skeleton-box" />
              </span>
            </div>
            <div className="ad-body diu-promo-body">
              <div className="ad-top diu-promo-top">
                <span className="ad-brand diu-promo-brand">
                  <i />
                  <div className="h-3.5 w-20 rounded skeleton-box" />
                </span>
                <span className="ad-adv diu-promo-adv opacity-50">
                  <div className="h-3.5 w-28 rounded skeleton-box" />
                </span>
              </div>
              <div className="h-6 w-3/4 max-w-[400px] rounded-lg skeleton-box my-3" />
              <div className="h-10 w-28 rounded-xl skeleton-box" />
            </div>
          </article>
        </div>
      </section>

      {/* 3. QUICK SERVICES GRID matching .hm-sec and .hm-tools */}
      <section className="hm-sec" id="tools">
        <div className="w">
          <div className="hm-sh">
            <div>
              <h2>What do you need today?</h2>
              <p>Hand notes, teacher directories, campus transport and student utilities, all in one place.</p>
            </div>
            <span className="ex opacity-60">Explore all tools</span>
          </div>

          <div className="hm-tools">
            {SERVICES.map((s, idx) => {
              const Icon = s.icon;
              return (
                <div
                  key={idx}
                  className="hm-t flex flex-col justify-between"
                >
                  <div>
                    <div className="hm-ti">
                      <span className="ic skeleton-box grid place-items-center opacity-70">
                        <Icon className="i" strokeWidth={1.7} />
                      </span>
                      <span className="go grid place-items-center opacity-40">
                        <ArrowUpRight className="i" strokeWidth={1.7} />
                      </span>
                    </div>
                    <div className="h-5 w-36 rounded-md skeleton-box mb-2" />
                    <div className="h-3.5 w-full rounded skeleton-box mb-1.5" />
                    <div className="h-3.5 w-3/4 rounded skeleton-box" />
                  </div>
                  <div className="hm-tg">
                    {s.tags.map((_, ti) => (
                      <div
                        key={ti}
                        className="h-5 w-16 rounded-full skeleton-box"
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. FEATURE BAND matching FeatureBand.tsx */}
      <div className="band select-none">
        <div className="w">
          <div className="fsl">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="fs">
                  <span className="ic w-11 h-11 rounded-[12px] skeleton-box grid place-items-center text-[var(--fg)] opacity-70">
                    <Icon className="i" strokeWidth={1.7} />
                  </span>
                  <div className="h-5 w-32 rounded-md skeleton-box my-2" />
                  <div className="h-3.5 w-full rounded skeleton-box mb-1.5" />
                  <div className="h-3.5 w-4/5 rounded skeleton-box" />
                </div>
              );
            })}
          </div>
          <div className="dots" aria-hidden="true">
            <i className="on" />
            <i />
            <i />
          </div>
        </div>
      </div>

      {/* 5. ACADEMIC FAQ SECTION matching AcademicFaqSection.tsx */}
      <section id="faq">
        <div className="w fq">
          <div className="hd">
            <div>
              <h2>Frequently asked questions</h2>
              <p>
                Everything you need to know about DIU Sync routines, the question bank and campus transport.
              </p>
            </div>
          </div>

          <div className="qs" id="qs">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="p-4 sm:p-5 rounded-[16px] border border-[var(--bd)] bg-[var(--card)] flex items-center justify-between mb-3"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <div className="w-8 h-8 rounded-lg skeleton-box shrink-0" />
                  <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                    <div className="h-3 w-20 rounded skeleton-box" />
                    <div className="h-4 w-3/4 max-w-[360px] rounded skeleton-box" />
                  </div>
                </div>
                <div className="w-5 h-5 rounded-full skeleton-box shrink-0 opacity-40 ml-3" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FOUND AN ISSUE CTA matching page.tsx */}
      <section>
        <div className="w">
          <div className="cta select-none">
            <div>
              <h2>Found an issue?</h2>
              <p>
                Our student maintainers keep improving the routine parsers and question bank archives. Let us know if you find an issue or need assistance.
              </p>
            </div>
            <div className="r">
              <span className="btn p pointer-events-none opacity-80">
                Contact maintainers
              </span>
              <span className="btn pointer-events-none opacity-70">
                Community feedback
              </span>
            </div>
          </div>
        </div>
      </section>

      <div style={{ height: "72px" }} />
    </div>
  );
}
