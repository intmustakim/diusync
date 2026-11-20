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
      {/* 1. HERO SECTION matching exact .hero grid layout in globals.css */}
      <div className="w hero">
        {/* Daffodil International University Tag */}
        <span className="tag">
          <i />
          Daffodil International University
        </span>

        {/* Display Heading matching clamp typography and breakpoints with sleek shimmering bars */}
        <h1 className="d select-none">
          <div className="flex flex-col gap-3 my-2">
            <div className="h-10 sm:h-14 md:h-16 w-4/5 max-w-[480px] rounded-2xl skeleton-box" />
            <div className="h-10 sm:h-14 md:h-16 w-3/5 max-w-[340px] rounded-2xl skeleton-box" />
          </div>
        </h1>

        {/* Subtitle matching .sub clamp text */}
        <div className="sub select-none">
          <div className="flex flex-col gap-2 mb-2">
            <div className="h-4 w-full max-w-[320px] rounded-md skeleton-box" />
            <div className="h-4 w-4/5 max-w-[240px] rounded-md skeleton-box" />
          </div>
        </div>

        {/* Search Command Box matching .cmd in globals.css */}
        <div className="cmd" role="search">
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

          {/* Search Row matching .row layout in globals.css */}
          <div className="relative">
            <div className="row">
              {/* Department Dropdown Placeholder */}
              <div className="dp min-w-[220px]">
                <div className="h-[48px] rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] flex items-center px-3.5 gap-2.5">
                  <Building2 className="w-4 h-4 text-[var(--mut)] shrink-0 opacity-40" strokeWidth={1.7} />
                  <div className="h-3.5 w-32 rounded-md skeleton-box" />
                  <ChevronDown className="w-4 h-4 text-[var(--mut)] ml-auto shrink-0 opacity-30" strokeWidth={1.7} />
                </div>
              </div>

              {/* Search Input Placeholder */}
              <div className="fl q">
                <Search className="i opacity-40" strokeWidth={1.7} />
                <div className="h-3.5 w-44 rounded-md skeleton-box" />
              </div>

              {/* Submit Button Placeholder */}
              <div className="btn p pointer-events-none opacity-90 shrink-0 flex items-center justify-center gap-2">
                <div className="h-3.5 w-20 rounded-md bg-white/40 dark:bg-white/40 bg-black/20" />
                <ArrowRight className="i opacity-80" strokeWidth={1.7} />
              </div>
            </div>
          </div>

          {/* Quick Batch Chips */}
          <div className="chips" id="ch">
            <span>Batch</span>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="chip flex items-center justify-center">
                <div className="h-3 w-5 rounded skeleton-box" />
              </div>
            ))}
            <span className="hint">
              <div className="h-3 w-40 rounded skeleton-box" />
            </span>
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
      </div>

      {/* 2. STATS BAR matching .stats in globals.css */}
      <div className="w" style={{ textAlign: "center" }}>
        <div className="stats select-none">
          <div>
            <b className="d flex items-center">
              <div className="h-10 min-[700px]:h-14 w-14 rounded-xl skeleton-box" />
            </b>
            <span>Departments</span>
          </div>
          <div>
            <b className="d flex items-center">
              <div className="h-10 min-[700px]:h-14 w-16 rounded-xl skeleton-box" />
            </b>
            <span>Batches</span>
          </div>
          <div>
            <b className="d flex items-center">
              <div className="h-10 min-[700px]:h-14 w-20 rounded-xl skeleton-box" />
            </b>
            <span>Sections</span>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 mt-5 border-b border-[var(--fg)] pb-0.5 opacity-50">
          <div className="h-3.5 w-60 rounded skeleton-box" />
          <ArrowRight className="i" strokeWidth={1.7} />
        </div>
      </div>

      {/* 3. QUICK SERVICES GRID matching #tools in globals.css */}
      <section id="tools">
        <div className="w">
          <div className="hd">
            <div>
              <h2>What do you need today?</h2>
              <p>Hand notes, teacher directories, campus transport and student utilities, all in one place.</p>
            </div>
            <span className="u opacity-60">Explore all tools</span>
          </div>

          <div className="sv">
            {SERVICES.map((s, idx) => {
              const Icon = s.icon;
              return (
                <div
                  key={idx}
                  className="rounded-[18px] border border-[var(--bd)] bg-[var(--card)] p-[22px] max-[699px]:p-[14px] max-[699px]:rounded-[16px] flex flex-col justify-between min-h-[175px]"
                >
                  <div>
                    <div className="top flex justify-between items-start mb-6 max-[699px]:mb-4">
                      <span className="ic w-11 h-11 max-[699px]:w-[38px] max-[699px]:h-[38px] rounded-[12px] skeleton-box grid place-items-center text-[var(--fg)] opacity-70">
                        <Icon className="i" strokeWidth={1.7} />
                      </span>
                      <span className="go w-8 h-8 max-[699px]:w-7 max-[699px]:h-7 rounded-full border border-[var(--bd)] grid place-items-center text-[var(--mut)] opacity-40">
                        <ArrowUpRight className="i" strokeWidth={1.7} />
                      </span>
                    </div>
                    <div className="h-5 w-36 rounded-md skeleton-box mb-2" />
                    <div className="h-3.5 w-full rounded skeleton-box mb-1.5" />
                    <div className="h-3.5 w-3/4 rounded skeleton-box" />
                  </div>
                  <div className="tg flex flex-wrap gap-1.5 pt-4 max-[699px]:pt-3">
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
