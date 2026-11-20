"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig, useContributors } from "@/lib/db";
import {
  Calendar,
  MapPin,
  UserCheck,
  Zap,
  Info,
  BookOpen,
  Smartphone,
  Settings,
  Droplet,
  Calculator,
  Link as LinkIcon,
  Users,
  ExternalLink,
  Heart,
  Send,
  Mail
} from "lucide-react";
import "./about.css";

const GUIDE_ITEMS = [
  {
    id: "g1",
    icon: Calendar,
    title: "Finding your class routine",
    goal: "Check what classes you have today instantly.",
    steps: [
      "Go to the <b>Routine</b> page from the menu.",
      "Select your <b>Shift</b> (Day/Evening), <b>Batch</b>, and <b>Section</b>.",
      "The app will automatically filter the massive routine file and show only your classes!",
      "<b>Magic trick:</b> The website remembers your selection. The next time you open the app, your routine will load instantly without you clicking anything."
    ]
  },
  {
    id: "g2",
    icon: MapPin,
    title: "Locating empty rooms",
    goal: "Find a quiet, empty classroom to study or hang out in.",
    steps: [
      "Go to the <b>Rooms</b> page from the menu.",
      "The system automatically detects the current day and time, and instantly shows you which rooms are empty right now.",
      "Want to plan for later? Use the day/time dropdowns to check room availability in the future."
    ]
  },
  {
    id: "g3",
    icon: UserCheck,
    title: "Faculty portal & dashboard",
    goal: "Allow teachers to manage their personalized schedules and view courses.",
    steps: [
      "Teachers can go to the <b>Faculty Login</b> page. Students can also view this page as a guest.",
      "Once logged in, teachers access a clean <b>Dashboard</b> where they see their personal routine across all batches they teach.",
      "Teachers can manage their assigned rooms and view their specific registered courses."
    ]
  },
  {
    id: "g4",
    icon: BookOpen,
    title: "Study notes & registered courses",
    goal: "Access academic resources efficiently.",
    steps: [
      "Check out the <b>Notes</b> page from the menu to find study materials and lecture slides.",
      "The <b>Registered Courses</b> page lists all active courses being taught in the current semester, including course code and title."
    ]
  },
  {
    id: "g5",
    icon: Smartphone,
    title: "App installation & offline mode",
    goal: "Use the website like a native mobile app without internet.",
    steps: [
      "This website is a Progressive Web App (PWA). If you are on a mobile browser (Chrome/Safari), look for the <b>“Add to Home Screen”</b> or <b>“Install App”</b> prompt.",
      "Once installed, the app works <b>offline</b>! It caches the routine data so you can check your routine even when you don’t have WiFi or mobile data."
    ]
  },
  {
    id: "g6",
    icon: Settings,
    title: "Settings & notifications",
    goal: "Customize the app experience.",
    steps: [
      "Click the <b>Settings (Gear)</b> icon in the menu. Here you can toggle between <b>Light Mode</b> and <b>Dark Mode</b>, or reset your local data cache if needed.",
      "Click the <b>Bell</b> icon to view <b>Broadcast Notifications</b> from the admins."
    ]
  },
  {
    id: "g7",
    icon: Droplet,
    title: "Blood donors",
    goal: "Find blood donors in emergency situations quickly.",
    steps: [
      "Go to the <b>Blood Donors</b> page from the main menu.",
      "You can search for donors by their blood group, location, or department.",
      "You can also register yourself as a blood donor to help others in need!"
    ]
  },
  {
    id: "g8",
    icon: Calculator,
    title: "CGPA calculator",
    goal: "Calculate and track your semester CGPA effortlessly.",
    steps: [
      "Open the <b>CGPA Calculator</b> from the menu.",
      "Add your courses, credits, and expected or achieved grades.",
      "The calculator instantly updates your total CGPA for the semester."
    ]
  },
  {
    id: "g9",
    icon: LinkIcon,
    title: "Quick links",
    goal: "Access all essential university portals from one place.",
    steps: [
      "No need to bookmark multiple DIU websites. The <b>Quick Links</b> section has everything.",
      "Directly jump to the Student Portal, BLC, Smart DIU, and other important university resources."
    ]
  }
];

export default function About() {
  const { config } = useSiteConfig();
  const { contributors } = useContributors();
  useTrackVisit();

  const [activeGuideId, setActiveGuideId] = useState("g1");

  useEffect(() => {
    const handleScroll = () => {
      const elements = GUIDE_ITEMS.map((g) => document.getElementById(g.id)).filter(Boolean);
      for (const el of elements) {
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 200 && rect.bottom >= 100) {
          setActiveGuideId(el.id);
          break;
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const topContributors = contributors.slice(0, 5);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="about-page flex-1 w-full">
        <div className="w">
          {/* Hero */}
          <div className="ph">
            <span className="ey">
              <i />
              Community initiative
            </span>
            <h1>
              <span>Simplifying</span>
              <span>class routines.</span>
            </h1>
            <p>
              The official class routine portal for every department at Daffodil International
              University. We built this platform to make finding your daily class schedule as
              effortless as possible. No more digging through PDFs.
            </p>
          </div>

          {/* Capabilities */}
          <section className="sec">
            <div className="sh">
              <span className="ey">
                <Zap className="i" strokeWidth={1.7} />
                Capabilities
              </span>
              <h2>Core platform features</h2>
              <p>
                A seamless experience powered by modern technology to bring you accurate data
                instantly.
              </p>
            </div>
            <div className="g3">
              <div className="cd">
                <span className="ic">
                  <Calendar className="i" strokeWidth={1.7} />
                </span>
                <h3>Class routine sync</h3>
                <p>
                  Automatically saves your batch and section so you never have to select them
                  twice. Instant offline access.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <MapPin className="i" strokeWidth={1.7} />
                </span>
                <h3>Empty room finder</h3>
                <p>
                  Instantly locate vacant rooms for group studies or club meetings using real-time
                  schedule cross-referencing.
                </p>
              </div>
              <div className="cd">
                <span className="ic">
                  <UserCheck className="i" strokeWidth={1.7} />
                </span>
                <h3>Faculty portal</h3>
                <p>
                  Dedicated workspaces for teachers to manage their routines, view registered
                  courses, and stay organized.
                </p>
              </div>
            </div>
          </section>

          {/* Comprehensive Guide */}
          <section className="sec" id="guide">
            <div className="sh">
              <span className="ey">
                <Info className="i" strokeWidth={1.7} />
                Comprehensive guide
              </span>
              <h2>How to use the website</h2>
              <p>
                We’ve built this platform with convenient features to make your academic life
                easier. If you’re stuck or want to learn what the app can do, explore this guide.
              </p>
            </div>
            <div className="gl">
              <nav className="toc" aria-label="Guide contents">
                <h4>On this page</h4>
                <div id="toc">
                  {GUIDE_ITEMS.map((g, idx) => (
                    <a
                      key={g.id}
                      href={`#${g.id}`}
                      className={activeGuideId === g.id ? "on" : ""}
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveGuideId(g.id);
                        document.getElementById(g.id)?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      {idx + 1}. {g.title}
                    </a>
                  ))}
                </div>
              </nav>

              <div className="gus" id="gus">
                {GUIDE_ITEMS.map((g, idx) => {
                  const Icon = g.icon;
                  return (
                    <article className="gu" id={g.id} key={g.id}>
                      <div className="hd2">
                        <span className="ic">
                          <Icon className="i" strokeWidth={1.7} />
                        </span>
                        <h3>
                          {idx + 1}. {g.title}
                        </h3>
                      </div>
                      <div className="goal">
                        <b>Goal:</b> {g.goal}
                      </div>
                      <ul className="bl">
                        {g.steps.map((s, sIdx) => (
                          <li key={sIdx} dangerouslySetInnerHTML={{ __html: s }} />
                        ))}
                      </ul>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Community & Team */}
          <section className="sec">
            <div className="cm">
              <div>
                <span className="ey">
                  <Users className="i" strokeWidth={1.7} />
                  Community &amp; team
                </span>
                <h2>Developers &amp; contributors</h2>
                <p>
                  Meet the passionate students, engineers, and mentors who built and maintain
                  DIUSync. Check out their profiles, roles, and open source contributions on our
                  dedicated page.
                </p>
              </div>
              <div className="rg">
                <div className="stk" aria-hidden="true">
                  {topContributors.length > 0 ? (
                    topContributors.map((c, i) => (
                      <span key={i} title={c.name}>
                        {c.name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </span>
                    ))
                  ) : (
                    <>
                      <span>MS</span>
                      <span>SD</span>
                      <span>NH</span>
                      <span>MA</span>
                    </>
                  )}
                </div>
                <Link className="btn p" href="/contributors">
                  Meet all contributors
                  <ExternalLink className="i" strokeWidth={1.7} />
                </Link>
              </div>
            </div>

            {/* Support Our Student Project */}
            <div className="sp2">
              <div className="hd2">
                <span className="ic">
                  <Heart className="i" strokeWidth={1.7} />
                </span>
                <div>
                  <h3>Support our student project</h3>
                  <small>Free, independent, and student-maintained academic infrastructure.</small>
                </div>
              </div>
              <p>
                DIUSync is operated voluntarily by engineering students without administrative
                funding. We cover cloud database hosting, real-time PDF parsing compute, and domain
                fees out of pocket. If you find DIUSync helpful in your university life, consider
                supporting the project by sharing it with classmates, submitting routine corrections,
                or volunteering as a contributor.
              </p>
              <div className="bt">
                <Link className="btn p" href="/feedback">
                  <Send className="i" strokeWidth={1.7} />
                  Send support or feedback
                </Link>
                <Link className="btn" href="/contact">
                  <Mail className="i" strokeWidth={1.7} />
                  Contact maintainers
                </Link>
              </div>
            </div>

            <div className="gt2">
              <b>Get in touch</b>
              <a href="mailto:diusync@gmail.com">diusync@gmail.com</a>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
