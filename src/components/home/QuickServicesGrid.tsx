"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import {
  FileText,
  FileCheck2,
  CalendarClock,
  Bus,
  GraduationCap,
  Calculator,
  Users,
  DoorClosed,
  ArrowRight,
  Wallet,
  Target,
  MapPin,
  BookOpen,
} from "lucide-react";
import "@/components/home/home-v2.css";

interface ServiceCard {
  id?: string;
  href: string;
  color: string;
  icon: typeof FileText;
  title: string;
  description: string;
  tags: string[];
}

const SERVICE_CARDS: ServiceCard[] = [
  {
    href: "/handnotes",
    color: "#2563eb",
    icon: FileText,
    title: "Hand notes",
    description:
      "Study materials, lecture slides, lab reports and notes shared by DIU students.",
    tags: ["Class notes", "PDF & docs", "All departments"],
  },
  {
    href: "/coverpage",
    color: "#6366f1",
    icon: FileCheck2,
    title: "Cover page studio",
    description:
      "Generate official DIU assignment and lab report cover pages with 1-click Docx, PDF & Print.",
    tags: ["Assignment & Lab", "DOCX & PDF", "Faculty auto-fill"],
  },
  {
    href: "/routine-matcher",
    color: "#0891b2",
    icon: CalendarClock,
    title: "Routine matcher",
    description:
      "Compare timetables between friends, sections or teachers to find common free slots instantly.",
    tags: ["Common free slots", "Weekly heatmap", "Group study"],
  },
  {
    href: "/transport",
    color: "#d97706",
    icon: Bus,
    title: "Transport schedules",
    description:
      "Live DIU bus routes, campus shuttle departure timings and stoppage locations.",
    tags: ["All routes", "Campus shuttle", "Timings"],
  },
  {
    href: "/faculty",
    color: "#7c3aed",
    icon: GraduationCap,
    title: "Faculty directory",
    description:
      "Find teacher initials, designations, room numbers, emails and consultation hours.",
    tags: ["Search initials", "Room numbers", "Emails"],
  },
  {
    href: "/cgpa",
    color: "#16a34a",
    icon: Calculator,
    title: "CGPA calculator",
    description:
      "Calculate semester GPA, predict cumulative CGPA and track your target honors marks.",
    tags: ["DIU 4.00 scale", "Target planner"],
  },
  {
    href: "/cr-info",
    color: "#db2777",
    icon: Users,
    title: "CR directory",
    description:
      "Connect with the Class Representatives of your batch and section for updates and notices.",
    tags: ["Section CRs", "Verified contacts", "Notices"],
  },
  {
    id: "room",
    href: "/empty-rooms",
    color: "#0d9488",
    icon: DoorClosed,
    title: "Empty classrooms",
    description:
      "Locate free classrooms and labs right now for quiet self-study or group discussion.",
    tags: ["Real-time free slots", "Campus wide"],
  },
  {
    href: "/tuition-calculator",
    color: "#16a34a",
    icon: Wallet,
    title: "Tuition & waiver",
    description:
      "Estimate DIU semester fees by department, per-credit rates, merit/SGPA waivers and 40/30/30 splits.",
    tags: ["16 departments", "Waiver 10%–100%", "Installments"],
  },
  {
    href: "/grade-predictor",
    color: "#4f46e5",
    icon: Target,
    title: "Marks & retake simulator",
    description:
      "Calculate required Final Exam marks (Theory & Lab) and simulate retake CGPA improvements.",
    tags: ["Final target", "Theory & Lab", "Retake CGPA"],
  },
  {
    href: "/campus-map",
    color: "#0ea5e9",
    icon: MapPin,
    title: "DSC campus map & rooms",
    description:
      "Decode any Smart City room code (KT, AB1–AB4, G1) and get walking directions from Gate or Bus Stand.",
    tags: ["Room decoder", "Floor finder", "Ashulia DSC"],
  },
  {
    href: "/questionbank",
    color: "#e11d48",
    icon: BookOpen,
    title: "Question bank",
    description:
      "Browse verified previous semester Midterm, Final and Quiz question papers across DIU departments.",
    tags: ["Midterm & Final", "Verified PDFs", "All batches"],
  },
];

export function QuickServicesGrid() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    const cards = Array.from(root.querySelectorAll<HTMLElement>(".hm-rv"));
    if (cards.length === 0) return;

    const rm =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm || typeof IntersectionObserver === "undefined") {
      cards.forEach((el) => el.classList.add("in"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );

    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        card.classList.add("in");
      } else {
        observer.observe(card);
      }
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div className="w">
      <section ref={sectionRef} id="tools" className="hm-sec">
        <div className="hm-sh">
          <div>
            <h2>What do you need today?</h2>
            <p>
              Hand notes, teacher directories, campus transport and student utilities, all in one
              place.
            </p>
          </div>
          <Link className="ex" href="/menu">
            Explore all tools
            <ArrowRight className="i" strokeWidth={1.7} />
          </Link>
        </div>

        <div className="hm-tools">
          {SERVICE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                id={card.id}
                href={card.href}
                className="hm-t hm-rv"
                style={{ "--k": card.color } as CSSProperties}
              >
                <span className="hm-ic">
                  <Icon className="i" strokeWidth={1.7} />
                </span>
                <span className="hm-ar">
                  <ArrowRight
                    className="i"
                    style={{ width: 16, height: 16 }}
                    strokeWidth={1.7}
                  />
                </span>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
                <div className="hm-tg">
                  {card.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
