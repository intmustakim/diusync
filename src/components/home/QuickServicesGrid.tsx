"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  FileQuestion,
  Bus,
  GraduationCap,
  Calculator,
  Users,
  Building2,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
} from "lucide-react";

interface ServiceItem {
  href: string;
  badge: string;
  title: string;
  description: string;
  tags: string[];
  icon: typeof FileQuestion;
  iconBg: string;
  iconColor: string;
  iconBorder: string;
}

const SERVICES: ServiceItem[] = [
  {
    href: "/questionbank",
    badge: "Question Bank",
    title: "Question Papers",
    description: "Past quiz, midterm, and final exam papers across all 14 departments with instant search.",
    tags: ["2,700+ Papers", "Midterm & Final", "Quiz"],
    icon: FileQuestion,
    iconBg: "bg-indigo-500/10",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    iconBorder: "border-indigo-500/20",
  },
  {
    href: "/transport",
    badge: "Campus Commute",
    title: "Transport Schedules",
    description: "Live DIU bus routes, campus shuttle departure timings, and stoppage locations.",
    tags: ["All Routes", "Campus Shuttle", "Timings"],
    icon: Bus,
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconBorder: "border-emerald-500/20",
  },
  {
    href: "/faculty",
    badge: "Mentors & Teachers",
    title: "Faculty Directory",
    description: "Find teacher initials, designations, room numbers, emails, and consultation hours.",
    tags: ["Search Initials", "Room Numbers", "Emails"],
    icon: GraduationCap,
    iconBg: "bg-sky-500/10",
    iconColor: "text-sky-600 dark:text-sky-400",
    iconBorder: "border-sky-500/20",
  },
  {
    href: "/cgpa",
    badge: "Academic Planner",
    title: "CGPA Calculator",
    description: "Calculate semester GPA, predict cumulative CGPA, and track your target honors marks.",
    tags: ["DIU 4.00 Scale", "Target Planner", "Fast"],
    icon: Calculator,
    iconBg: "bg-violet-500/10",
    iconColor: "text-violet-600 dark:text-violet-400",
    iconBorder: "border-violet-500/20",
  },
  {
    href: "/cr-info",
    badge: "Student Reps",
    title: "CR Directory",
    description: "Connect directly with your batch & section Class Representatives for updates & notices.",
    tags: ["Section CRs", "Verified Contacts", "Notices"],
    icon: Users,
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-600 dark:text-amber-400",
    iconBorder: "border-amber-500/20",
  },
  {
    href: "/empty-rooms",
    badge: "Study Spaces",
    title: "Empty Classrooms",
    description: "Locate currently free classrooms and labs for quiet self-study or group discussion.",
    tags: ["Real-time Free Slots", "Campus Wide"],
    icon: Building2,
    iconBg: "bg-rose-500/10",
    iconColor: "text-rose-600 dark:text-rose-400",
    iconBorder: "border-rose-500/20",
  },
];

export function QuickServicesGrid() {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:pt-14 sm:pb-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Essential Services</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground">
            What do you need today?
          </h2>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
            Past question papers, teacher directories, campus transport, and essential student utilities — all in one sync.
          </p>
        </div>
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary hover:text-primary/80 transition-colors shrink-0 group self-start sm:self-auto py-1"
        >
          <span>Explore all tools</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* Services Bento/Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {SERVICES.map((item, index) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.href}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ delay: index * 0.05, duration: 0.3 }}
              className="h-full"
            >
              <Link
                href={item.href}
                className="group relative flex flex-col justify-between h-full rounded-2xl sm:rounded-3xl border border-border/70 bg-card/60 hover:bg-card hover:border-border/90 transition-all duration-300 p-5 sm:p-6 shadow-xs hover:shadow-xl hover:shadow-black/5 dark:hover:shadow-primary/5 active:scale-[0.99] overflow-hidden"
              >
                {/* Minimal subtle background wash on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-foreground/[0.02] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                {/* Top Section */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div
                      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl ${item.iconBg} ${item.iconColor} border ${item.iconBorder} flex items-center justify-center transition-transform duration-300 group-hover:scale-105 shadow-xs`}
                    >
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] sm:text-[11px] font-medium tracking-wide uppercase text-muted-foreground px-2.5 py-0.5 rounded-full bg-muted/60 border border-border/60">
                        {item.badge}
                      </span>
                      <div className="w-8 h-8 rounded-full border border-border/60 bg-muted/40 flex items-center justify-center text-muted-foreground group-hover:bg-primary group-hover:border-primary group-hover:text-primary-foreground transition-all duration-300 group-hover:translate-x-0.5">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-base sm:text-lg font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                </div>

                {/* Bottom Tags */}
                <div className="mt-5 pt-3.5 border-t border-border/50 flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center text-[10px] sm:text-[11px] font-medium text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-md border border-border/40"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
