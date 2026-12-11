"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import "./about.css";

interface GuideItem {
  id: string;
  icon: string;
  color: string;
  title: string;
  goal: string;
  bullets: string[];
  link: [string, string] | null;
}

const GUIDE: GuideItem[] = [
  {
    id: "s1",
    icon: "cal",
    color: "#2563eb",
    title: "Finding your class routine",
    goal: "Check what classes you have today instantly.",
    bullets: [
      "Go to the <b>Routine</b> page from the menu.",
      "Select your <b>Shift</b> (Day/Evening), <b>Batch</b>, and <b>Section</b>.",
      "The app will automatically filter the massive routine file and show only your classes!",
      "*<b>Magic trick:</b> The website remembers your selection. The next time you open the app, your routine will load instantly without you clicking anything.",
    ],
    link: ["Open Routine", "/routine"],
  },
  {
    id: "s2",
    icon: "pin",
    color: "#16a34a",
    title: "Locating empty rooms",
    goal: "Find a quiet, empty classroom to study or hang out in.",
    bullets: [
      "Go to the <b>Rooms</b> page from the menu.",
      "The system automatically detects the current day and time, and instantly shows you which rooms are empty right now.",
      "Want to plan for later? Use the day/time dropdowns to check room availability in the future.",
    ],
    link: ["Find empty rooms", "/empty-rooms"],
  },
  {
    id: "s3",
    icon: "user",
    color: "#7c3aed",
    title: "Faculty portal & dashboard",
    goal: "Allow teachers to manage their personalized schedules and view courses.",
    bullets: [
      "Teachers can go to the <b>Faculty Login</b> page. Students can also view this page as a guest.",
      "Once logged in, teachers access a clean <b>Dashboard</b> where they see their personal routine across all batches they teach.",
      "Teachers can manage their assigned rooms and view their specific registered courses.",
    ],
    link: ["Faculty login", "/faculty/login"],
  },
  {
    id: "s4",
    icon: "book",
    color: "#d97706",
    title: "Study notes & registered courses",
    goal: "Access academic resources efficiently.",
    bullets: [
      "Check out the <b>Notes</b> page from the menu to find study materials and lecture slides.",
      "The <b>Registered Courses</b> page lists all active courses being taught in the current semester, including course code and title.",
    ],
    link: ["Browse notes", "/notes"],
  },
  {
    id: "s5",
    icon: "ph3a",
    color: "#0d9488",
    title: "App installation & offline mode",
    goal: "Use the website like a native mobile app without internet.",
    bullets: [
      "This website is a Progressive Web App (PWA). If you are on a mobile browser (Chrome/Safari), look for the <b>“Add to Home Screen”</b> or <b>“Install App”</b> prompt.",
      "Once installed, the app works <b>offline</b>! It caches the routine data so you can check your routine even when you don’t have WiFi or mobile data.",
    ],
    link: null,
  },
  {
    id: "s6",
    icon: "gear",
    color: "#64748b",
    title: "Settings & notifications",
    goal: "Customize the app experience.",
    bullets: [
      "Click the <b>Settings (Gear)</b> icon in the menu. Here you can toggle between <b>Light Mode</b> and <b>Dark Mode</b>, or reset your local data cache if needed.",
      "Click the <b>Bell</b> icon to view <b>Broadcast Notifications</b> from the admins.",
    ],
    link: null,
  },
  {
    id: "s7",
    icon: "dr3a",
    color: "#e11d48",
    title: "Blood donors",
    goal: "Find blood donors in emergency situations quickly.",
    bullets: [
      "Go to the <b>Blood Donors</b> page from the main menu.",
      "You can search for donors by their blood group, location, or department.",
      "You can also register yourself as a blood donor to help others in need!",
    ],
    link: ["Blood donors", "/blood-donors"],
  },
  {
    id: "s8",
    icon: "ca3a",
    color: "#2563eb",
    title: "CGPA calculator",
    goal: "Calculate and track your semester CGPA effortlessly.",
    bullets: [
      "Open the <b>CGPA Calculator</b> from the menu.",
      "Add your courses, credits, and expected or achieved grades.",
      "The calculator instantly updates your total CGPA for the semester.",
    ],
    link: ["Open calculator", "/cgpa"],
  },
  {
    id: "s9",
    icon: "lk3a",
    color: "#db2777",
    title: "Quick links",
    goal: "Access all essential university portals from one place.",
    bullets: [
      "No need to bookmark multiple DIU websites. The <b>Quick Links</b> section has everything.",
      "Directly jump to the Student Portal, BLC, Smart DIU, and other important university resources.",
    ],
    link: null,
  },
];

const TEAM: Array<[string, string]> = [
  ["MN", "#2563eb"],
  ["NH", "#7c3aed"],
  ["SD", "#d97706"],
  ["MIV", "#16a34a"],
  ["AI", "#db2777"],
];

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ");
}

export default function AboutPage() {
  useTrackVisit();

  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState("");
  const tocLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const filteredGuide = useMemo(() => {
    const s = query.trim().toLowerCase();
    if (!s) return GUIDE.map((item, idx) => ({ item, idx }));
    return GUIDE.map((item, idx) => ({ item, idx })).filter(({ item }) => {
      const text = stripTags(
        `${item.title} ${item.goal} ${item.bullets.join(" ")}`
      ).toLowerCase();
      return text.includes(s);
    });
  }, [query]);

  useEffect(() => {
    const els = filteredGuide
      .map(({ item }) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (els.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) {
          const id = visible.target.id;
          setActiveId(id);
          if (typeof window !== "undefined" && window.innerWidth < 1000) {
            tocLinkRefs.current[id]?.scrollIntoView({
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
  }, [filteredGuide]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* Exact SVG symbols from diu-sync-about.html */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <symbol id="ab-search" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </symbol>
          <symbol id="ab-arr" viewBox="0 0 24 24">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </symbol>
          <symbol id="ab-cal" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </symbol>
          <symbol id="ab-pin" viewBox="0 0 24 24">
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" />
            <circle cx="12" cy="10" r="3" />
          </symbol>
          <symbol id="ab-user" viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </symbol>
          <symbol id="ab-spark" viewBox="0 0 24 24">
            <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 3v4M21 5h-4" />
          </symbol>
          <symbol id="ab-info" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 16v-4M12 8h.01" />
          </symbol>
          <symbol id="ab-users" viewBox="0 0 24 24">
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2 21a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" />
          </symbol>
          <symbol id="ab-book" viewBox="0 0 24 24">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM20 17v4H6.5" />
          </symbol>
          <symbol id="ab-gear" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </symbol>
          <symbol id="ab-ph3a" viewBox="0 0 24 24">
            <rect x="6" y="2" width="12" height="20" rx="3" />
            <path d="M11 18h2" />
          </symbol>
          <symbol id="ab-dr3a" viewBox="0 0 24 24">
            <path d="M12 22a7 7 0 0 0 7-7c0-5-7-13-7-13S5 10 5 15a7 7 0 0 0 7 7z" />
          </symbol>
          <symbol id="ab-ca3a" viewBox="0 0 24 24">
            <rect x="4" y="2" width="16" height="20" rx="2" />
            <path d="M8 6h8M8 10h2M14 10h2M8 14h2M14 14h2M8 18h8" />
          </symbol>
          <symbol id="ab-lk3a" viewBox="0 0 24 24">
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </symbol>
          <symbol id="ab-ar3a" viewBox="0 0 24 24">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </symbol>
          <symbol id="ab-ex3a" viewBox="0 0 24 24">
            <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          </symbol>
          <symbol id="ab-ho3a" viewBox="0 0 24 24">
            <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" />
          </symbol>
          <symbol id="ab-sn3a" viewBox="0 0 24 24">
            <path d="m22 2-7 20-4-9-9-4zM22 2 11 13" />
          </symbol>
          <symbol id="ab-ml3a" viewBox="0 0 24 24">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-10 6L2 7" />
          </symbol>
        </defs>
      </svg>

      <main id="top" className="about-page flex-1 w-full pb-16">
        <div className="w">
          {/* Hero */}
          <div className="ab-h">
            <span className="ab-ey">
              <i />
              Community initiative
            </span>
            <h1>
              Simplifying <mark>class routines.</mark>
            </h1>
            <p className="ab-ld">
              The official class routine portal for every department at Daffodil
              International University. We built this platform to make finding
              your daily class schedule as effortless as possible. No more
              digging through PDFs.
            </p>
            <div className="ab-cta">
              <Link className="ab-b p" href="/routine">
                Open my routine
                <svg className="i">
                  <use href="#ab-arr" />
                </svg>
              </Link>
              <a className="ab-b" href="#guide">
                Read the guide
              </a>
            </div>
          </div>

          {/* Capabilities */}
          <div className="ab-sec ab-sh">
            <span className="ab-ey">
              <svg className="i">
                <use href="#ab-spark" />
              </svg>
              Capabilities
            </span>
            <h2>Core platform features</h2>
            <p>
              A seamless experience powered by modern technology to bring you
              accurate data instantly.
            </p>
            <div className="ab-ft">
              <div
                className="ab-f"
                style={{ "--k": "#2563eb" } as React.CSSProperties}
              >
                <span className="ic">
                  <svg className="i">
                    <use href="#ab-cal" />
                  </svg>
                </span>
                <h3>Class routine sync</h3>
                <p>
                  Automatically saves your batch and section so you never have to
                  select them twice. Instant offline access.
                </p>
              </div>
              <div
                className="ab-f"
                style={{ "--k": "#16a34a" } as React.CSSProperties}
              >
                <span className="ic">
                  <svg className="i">
                    <use href="#ab-pin" />
                  </svg>
                </span>
                <h3>Empty room finder</h3>
                <p>
                  Instantly locate vacant rooms for group studies or club meetings
                  using real-time schedule cross-referencing.
                </p>
              </div>
              <div
                className="ab-f"
                style={{ "--k": "#7c3aed" } as React.CSSProperties}
              >
                <span className="ic">
                  <svg className="i">
                    <use href="#ab-user" />
                  </svg>
                </span>
                <h3>Faculty portal</h3>
                <p>
                  Dedicated workspaces for teachers to manage their routines, view
                  registered courses, and stay organized.
                </p>
              </div>
            </div>
          </div>

          {/* Comprehensive Guide */}
          <div className="ab-sec ab-sh" id="guide">
            <span className="ab-ey">
              <svg className="i">
                <use href="#ab-info" />
              </svg>
              Comprehensive guide
            </span>
            <h2>How to use the website</h2>
            <p>
              We&rsquo;ve built this platform with convenient features to make
              your academic life easier. If you&rsquo;re stuck or want to learn
              what the app can do, explore this guide.
            </p>

            <div className="ab-gd">
              <label className="ab-sr">
                <svg className="i">
                  <use href="#ab-search" />
                </svg>
                <input
                  id="gq"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search the guide, e.g. offline or blood"
                  aria-label="Search the guide"
                />
              </label>

              <nav className="ab-tc" id="tc" aria-label="On this page">
                <small>On this page</small>
                {filteredGuide.map(({ item, idx }) => (
                  <a
                    key={item.id}
                    ref={(el) => {
                      tocLinkRefs.current[item.id] = el;
                    }}
                    href={`#${item.id}`}
                    className={activeId === item.id ? "on" : ""}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveId(item.id);
                      document
                        .getElementById(item.id)
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    <b>{idx + 1}</b>
                    {item.title}
                  </a>
                ))}
              </nav>

              <div className="ab-ls" id="ls">
                {filteredGuide.length > 0 ? (
                  filteredGuide.map(({ item, idx }) => {
                    const stepNum = ("0" + (idx + 1)).slice(-2);
                    const isOn = activeId === item.id;
                    return (
                      <article
                        key={item.id}
                        className={`ab-s ${isOn ? "on" : ""}`}
                        id={item.id}
                        style={{ "--k": item.color } as React.CSSProperties}
                      >
                        <div className="ab-st">
                          <span className="ic">
                            <svg className="i">
                              <use href={`#ab-${item.icon}`} />
                            </svg>
                          </span>
                          <div>
                            <small>STEP {stepNum}</small>
                            <h3>{item.title}</h3>
                          </div>
                        </div>
                        <div className="ab-gl">
                          <b>Goal</b>
                          <span>{item.goal}</span>
                        </div>
                        <ul>
                          {item.bullets.map((b, bIdx) =>
                            b.charAt(0) === "*" ? (
                              <li
                                key={bIdx}
                                className="mg"
                                dangerouslySetInnerHTML={{ __html: b.slice(1) }}
                              />
                            ) : (
                              <li
                                key={bIdx}
                                dangerouslySetInnerHTML={{ __html: b }}
                              />
                            )
                          )}
                        </ul>
                        {item.link && (
                          <Link className="ab-op" href={item.link[1]}>
                            {item.link[0]}
                            <svg className="i">
                              <use href="#ab-ar3a" />
                            </svg>
                          </Link>
                        )}
                      </article>
                    );
                  })
                ) : (
                  <div className="ab-ne">
                    <b>Nothing matches</b>
                    Try a different word, like routine, rooms or offline.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Developers & Contributors */}
          <div className="ab-tm">
            <div>
              <span className="ab-ey">
                <svg className="i">
                  <use href="#ab-users" />
                </svg>
                Community &amp; team
              </span>
              <h2>Developers &amp; contributors</h2>
              <p>
                Meet the passionate students, engineers, and mentors who built and
                maintain DIUSync. Check out their profiles, roles, and open source
                contributions on our dedicated page.
              </p>
            </div>
            <div>
              <div className="ab-av" style={{ marginBottom: 18 }}>
                {TEAM.map(([label, bg]) => (
                  <span key={label} style={{ background: bg }}>
                    {label}
                  </span>
                ))}
              </div>
              <Link className="ab-b p" href="/contributor">
                Meet all contributors
                <svg className="i">
                  <use href="#ab-ex3a" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Support Our Student Project */}
          <div className="ab-sp">
            <div className="hd">
              <span className="ic">
                <svg className="i">
                  <use href="#ab-ho3a" />
                </svg>
              </span>
              <div>
                <h2>Support our student project</h2>
                <small>
                  Free, independent, and student-maintained academic infrastructure.
                </small>
              </div>
            </div>
            <p>
              DIUSync is operated voluntarily by engineering students without
              administrative funding. We cover cloud database hosting, real-time
              PDF parsing compute, and domain fees out of pocket. If you find
              DIUSync helpful in your university life, consider supporting the
              project by sharing it with classmates, submitting routine corrections,
              or volunteering as a contributor.
            </p>
            <div className="bt">
              <Link className="ab-b" href="/feedback">
                <svg className="i">
                  <use href="#ab-sn3a" />
                </svg>
                Send support or feedback
              </Link>
              <a className="ab-b" href="mailto:contact@diusync.com">
                <svg className="i">
                  <use href="#ab-ml3a" />
                </svg>
                Contact maintainers
              </a>
            </div>
            <span className="em">contact@diusync.com</span>
          </div>
        </div>
      </main>

      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
