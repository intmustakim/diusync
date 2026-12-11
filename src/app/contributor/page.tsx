"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  Sparkles,
  ArrowRight,
  Crown,
  GraduationCap,
  Search,
  Briefcase,
  Code2,
  Bug,
  Award,
  CheckCircle2,
  ExternalLink,
  Send,
  ShieldCheck,
  Zap,
  Layers,
  Database,
  Smartphone,
} from "lucide-react";
import { get, ref } from "firebase/database";
import { db } from "@/lib/firebase";
import { useTrackVisit } from "@/lib/analytics";
import { useSiteConfig, useContributors } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { SiteFooter } from "@/components/SiteFooter";
import type { Contributor, ContributorForm } from "@/lib/types";
import "./contributor-v2.css";

const DEFAULT_FALLBACK_CONTRIBUTORS: Contributor[] = [
  {
    id: "lead-mustakim",
    name: "Mustakim Nur Salin",
    role: "Founder & Lead Developer",
    designation: "Full Stack & Systems Engineer",
    department: "SWE",
    batch: "Batch 48",
    quote: "Learn the fundamentals, build with purpose, and lead with innovation.",
    description: "Learn the fundamentals, build with purpose, and lead with innovation.",
    isLead: true,
    isAdvisor: false,
    active: true,
    githubUrl: "https://github.com/mustakim-error",
    portfolioUrl: "https://mustakim.dev",
    messageUrl: "mailto:contact@diusync.com",
    imageUrl: "https://github.com/mustakim-error.png",
    skills: [
      { icon: "zap", label: "Routine Engine" },
      { icon: "layers", label: "UI Architecture" },
      { icon: "db", label: "Realtime DB" },
      { icon: "phone", label: "Mobile PWA" },
    ],
  },
  {
    id: "advisor-sayone",
    name: "Sayone Dey",
    role: "Advisor",
    roleIcon: "cap",
    department: "SWE",
    batch: "Lecturer",
    designation: "Lecturer",
    isLead: false,
    isAdvisor: true,
    active: true,
    linkedinUrl: "https://www.linkedin.com/in/sayone-dey",
  },
  {
    id: "contrib-nahid",
    name: "Nahid Hossain Sajid",
    role: "Routine Contributor",
    roleIcon: "code",
    department: "F&B",
    batch: "Batch 262",
    isLead: false,
    isAdvisor: false,
    active: true,
    githubUrl: "https://github.com/nahid-hossain-sajid",
  },
  {
    id: "contrib-abir",
    name: "Md Muhtasim Islam Abir",
    role: "Bug Reporter / Tester",
    roleIcon: "bug",
    department: "SWE",
    batch: "Batch 48",
    isLead: false,
    isAdvisor: false,
    active: true,
    githubUrl: "https://github.com/MuhtasimAbir",
  },
];

const DEPT_COLORS: Record<string, string> = {
  SWE: "#2563eb",
  CSE: "#7c3aed",
  "F&B": "#d97706",
  EEE: "#0d9488",
  BBA: "#16a34a",
};

const OPEN_ROLES = [
  "Routine Contributor",
  "Department Coordinator",
  "Bug Hunter & QA",
  "UI/UX Designer",
  "Frontend Contributor",
  "Content & Moderator",
];

type RoleTab = "all" | "lead" | "advisor" | "contrib";

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join("")
    .toUpperCase();
}

function renderSkillIcon(icon?: string) {
  switch (icon) {
    case "zap":
      return <Zap className="i" />;
    case "layers":
      return <Layers className="i" />;
    case "db":
      return <Database className="i" />;
    case "phone":
      return <Smartphone className="i" />;
    default:
      return <Code2 className="i" />;
  }
}

function renderRoleIcon(person: Contributor) {
  if (person.isLead) return <Crown className="i" />;
  if (person.isAdvisor || person.roleIcon === "cap") return <GraduationCap className="i" />;
  if (person.roleIcon === "bug" || person.role?.toLowerCase().includes("bug")) {
    return <Bug className="i" />;
  }
  return <Code2 className="i" />;
}

function GithubIcon() {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3-.3 6.2-1.5 6.2-6.7a5.2 5.2 0 0 0-1.4-3.6 4.9 4.9 0 0 0-.1-3.6s-1.1-.3-3.7 1.4a12.8 12.8 0 0 0-6.6 0C6.9 2.3 5.8 2.6 5.8 2.6a4.9 4.9 0 0 0-.1 3.6A5.2 5.2 0 0 0 4.3 9.8c0 5.2 3.2 6.4 6.2 6.7a3.4 3.4 0 0 0-.9 2.6V22" />
    </svg>
  );
}

function LinkedinIcon() {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function AvatarBlock({ person }: { person: Contributor }) {
  const [imgFailed, setImgFailed] = useState(false);
  const deptColor = DEPT_COLORS[(person.department || "").trim()] || "#64748b";
  const showPhoto = Boolean(person.imageUrl) && !imgFailed;

  return (
    <span
      className="ct-av"
      style={{ "--c": deptColor } as React.CSSProperties}
    >
      {getInitials(person.name || "DS")}
      {showPhoto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={person.imageUrl}
          alt={person.name}
          onError={() => setImgFailed(true)}
        />
      )}
      <i className="ct-ol" />
    </span>
  );
}

export default function ContributorPage() {
  useTrackVisit();
  const { loading: configLoading } = useSiteConfig();
  const { contributors, loading: contributorsLoading } = useContributors();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<RoleTab>("all");
  const [selectedDept, setSelectedDept] = useState<string>("");
  const [activeApplySlug, setActiveApplySlug] = useState<string | null>(null);

  const isLoading = useMinLoadingTime(configLoading || contributorsLoading);

  useEffect(() => {
    let cancelled = false;
    get(ref(db, "contributorForms"))
      .then((snap) => {
        if (cancelled || !snap.exists()) return;
        const map = snap.val() as Record<string, ContributorForm>;
        const activeForms = Object.values(map)
          .filter((f) => f && f.status === "active" && f.slug)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        if (activeForms.length > 0) {
          const preferred =
            activeForms.find(
              (f) =>
                (f.title || "").toLowerCase().includes("recruit") ||
                (f.title || "").toLowerCase().includes("contributor")
            ) || activeForms[0];
          setActiveApplySlug(preferred.slug);
        }
      })
      .catch(() => {
        // Ignore silent lookup error
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeContributors = useMemo(() => {
    const pool =
      contributors && contributors.length > 0
        ? contributors
        : DEFAULT_FALLBACK_CONTRIBUTORS;
    return pool.filter((c) => c.active !== false);
  }, [contributors]);

  const leads = useMemo(
    () => activeContributors.filter((c) => c.isLead),
    [activeContributors]
  );
  const advisors = useMemo(
    () => activeContributors.filter((c) => c.isAdvisor),
    [activeContributors]
  );
  const team = useMemo(
    () => activeContributors.filter((c) => !c.isLead && !c.isAdvisor),
    [activeContributors]
  );

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const c of activeContributors) {
      const d = (c.department || "").trim();
      if (d) set.add(d);
    }
    return Array.from(set);
  }, [activeContributors]);

  const filterList = (list: Contributor[]) => {
    const q = searchQuery.toLowerCase().trim();
    return list.filter((c) => {
      if (selectedDept && (c.department || "").trim() !== selectedDept) {
        return false;
      }
      if (!q) return true;
      const haystack = `${c.name || ""} ${c.role || ""} ${c.batch || ""} ${c.department || ""} ${c.designation || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  };

  const filteredLeads = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "lead") return [];
    return filterList(leads);
  }, [leads, activeTab, selectedDept, searchQuery]);

  const filteredAdvisors = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "advisor") return [];
    return filterList(advisors);
  }, [advisors, activeTab, selectedDept, searchQuery]);

  const filteredTeam = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "contrib") return [];
    return filterList(team);
  }, [team, activeTab, selectedDept, searchQuery]);

  const hasResults =
    filteredLeads.length > 0 ||
    filteredAdvisors.length > 0 ||
    filteredTeam.length > 0;

  if (isLoading) {
    return <PageLoader />;
  }

  const joinHref = activeApplySlug ? `/contributor/form/${activeApplySlug}` : "/contact";

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="ct-page flex-1 w-full pb-16">
        <div className="ct-w">
          {/* 1. Hero Header */}
          <div className="ct-h">
            <div>
              <span className="ct-ey">
                <i />
                <Users className="i" />
                Contributors &amp; maintainers
              </span>
              <h1>
                The people building <mark>DIU Sync</mark>
              </h1>
              <p className="ct-ld">
                An open community initiative by students and faculty mentors across Daffodil
                International University — keeping routines, academic tools, and campus utilities
                fast, reliable, and free for everyone.
              </p>
              <div className="ct-cta">
                <Link className="ct-b p" href={joinHref}>
                  <Sparkles className="i" />
                  Join the team
                </Link>
                <a className="ct-b" href="#dir">
                  Browse directory
                  <ArrowRight className="i" />
                </a>
              </div>
            </div>

            <div className="ct-ab">
              <small>{activeContributors.length} active builders across DIU</small>
              <div className="dp">
                {departments.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <p>
                Routine verification, QA testing, UI design, and parser engineering powered
                transparently by campus contributors.
              </p>
            </div>
          </div>

          {/* 2. Stats Row */}
          <div className="ct-st">
            <div>
              <div className="tp">
                Active roster
                <span className="ic">
                  <Users className="i" />
                </span>
              </div>
              <b>{activeContributors.length}</b>
              <small>Verified team members</small>
            </div>
            <div>
              <div className="tp">
                Project leads
                <span className="ic">
                  <Crown className="i" />
                </span>
              </div>
              <b>{leads.length}</b>
              <small>Architecture &amp; core</small>
            </div>
            <div>
              <div className="tp">
                Mentorship
                <span className="ic">
                  <GraduationCap className="i" />
                </span>
              </div>
              <b>{advisors.length}</b>
              <small>Faculty advisors</small>
            </div>
            <div>
              <div className="tp">
                Interdepartmental
                <span className="ic">
                  <Sparkles className="i" />
                </span>
              </div>
              <b>{departments.length}</b>
              <small>DIU departments represented</small>
            </div>
          </div>

          {/* 3. Filter Toolbar */}
          <div className="ct-fl" id="dir">
            <div className="ct-r1">
              <div className="ct-tabs" role="group" aria-label="Role">
                {(
                  [
                    ["all", "All", activeContributors.length],
                    ["lead", "Leads", leads.length],
                    ["advisor", "Advisors", advisors.length],
                    ["contrib", "Contributors", team.length],
                  ] as const
                ).map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={activeTab === key}
                    onClick={() => setActiveTab(key)}
                  >
                    {label}
                    <em>{count}</em>
                  </button>
                ))}
              </div>

              <label className="ct-sf">
                <Search className="i" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoComplete="off"
                  placeholder="Search by name, role, or batch"
                  aria-label="Search people"
                />
              </label>
            </div>

            <div className="ct-r2">
              <span>Department:</span>
              <button
                type="button"
                aria-pressed={selectedDept === ""}
                onClick={() => setSelectedDept("")}
              >
                All depts
              </button>
              {departments.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={selectedDept === d}
                  onClick={() => setSelectedDept(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Contributor Directory */}
          <div id="ls">
            {hasResults ? (
              <>
                {/* Leads */}
                {filteredLeads.length > 0 && (
                  <>
                    <div className="ct-sh">
                      <span className="ic">
                        <Crown className="i" />
                      </span>
                      <h2>Project leads &amp; architects</h2>
                      <span>{String(filteredLeads.length).padStart(2, "0")}</span>
                      <i />
                    </div>
                    {filteredLeads.map((p) => {
                      const quoteText = p.quote || p.description;
                      const leadLinks = [
                        p.githubUrl ? { href: p.githubUrl, label: "GitHub", icon: <GithubIcon /> } : null,
                        p.linkedinUrl ? { href: p.linkedinUrl, label: "LinkedIn", icon: <LinkedinIcon /> } : null,
                        p.portfolioUrl ? { href: p.portfolioUrl, label: "Portfolio", icon: <ExternalLink className="i" /> } : null,
                        p.messageUrl ? { href: p.messageUrl, label: "Contact", icon: <Send className="i" /> } : null,
                      ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

                      return (
                        <article key={p.id} className="ct-ld2">
                          <div className="ct-lw">
                            <AvatarBlock person={p} />
                          </div>
                          <div>
                            <div className="ct-nm">
                              <h3>{p.name}</h3>
                              <span className="ct-rl">
                                <Crown className="i" />
                                {p.role}
                              </span>
                            </div>
                            <div className="ct-mt">
                              {p.department && (
                                <span>
                                  <Briefcase className="i" />
                                  {p.department}
                                </span>
                              )}
                              {p.batch && (
                                <span>
                                  <GraduationCap className="i" />
                                  {p.batch}
                                </span>
                              )}
                            </div>
                            {quoteText && <p className="ct-q">{quoteText}</p>}
                            {p.skills && p.skills.length > 0 && (
                              <div className="ct-sk">
                                {p.skills.map((k, idx) => (
                                  <span key={idx}>
                                    {renderSkillIcon(k.icon)}
                                    {k.label}
                                  </span>
                                ))}
                              </div>
                            )}
                            {leadLinks.length > 0 && (
                              <div className="ct-ln">
                                {leadLinks.map((lnk) => (
                                  <a
                                    key={lnk.label}
                                    href={lnk.href}
                                    target={lnk.href.startsWith("http") ? "_blank" : undefined}
                                    rel={lnk.href.startsWith("http") ? "noopener noreferrer" : undefined}
                                  >
                                    {lnk.icon}
                                    {lnk.label}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </>
                )}

                {/* Advisors */}
                {filteredAdvisors.length > 0 && (
                  <>
                    <div className="ct-sh">
                      <span className="ic">
                        <GraduationCap className="i" />
                      </span>
                      <h2>Faculty advisors</h2>
                      <span>{String(filteredAdvisors.length).padStart(2, "0")}</span>
                      <i />
                    </div>
                    <div className="ct-gr">
                      {filteredAdvisors.map((p) => (
                        <ContributorSmallCard key={p.id} person={p} />
                      ))}
                    </div>
                  </>
                )}

                {/* Contributors */}
                {filteredTeam.length > 0 && (
                  <>
                    <div className="ct-sh">
                      <span className="ic">
                        <Code2 className="i" />
                      </span>
                      <h2>Contributors &amp; ambassadors</h2>
                      <span>{String(filteredTeam.length).padStart(2, "0")}</span>
                      <i />
                    </div>
                    <div className="ct-gr">
                      {filteredTeam.map((p) => (
                        <ContributorSmallCard key={p.id} person={p} />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="ct-em">
                <b>No one found</b>
                Try a different name, role or department.
              </div>
            )}
          </div>

          {/* 5. Info Trio */}
          <div className="ct-pr">
            <div className="ct-p">
              <div className="tp">
                <span className="ic">
                  <Code2 className="i" />
                </span>
                <span className="n">01</span>
              </div>
              <h3>Open source spirit</h3>
              <p>
                Built transparently for students by students. No paywalls, no clutter — strictly
                focused on fast, reliable campus utilities.
              </p>
            </div>
            <div className="ct-p">
              <div className="tp">
                <span className="ic">
                  <CheckCircle2 className="i" />
                </span>
                <span className="n">02</span>
              </div>
              <h3>Verified routines &amp; data</h3>
              <p>
                Department coordinators and CRs help verify class shifts, room updates, and faculty
                counseling hours every semester.
              </p>
            </div>
            <div className="ct-p">
              <div className="tp">
                <span className="ic">
                  <Award className="i" />
                </span>
                <span className="n">03</span>
              </div>
              <h3>Community recognition</h3>
              <p>
                Every developer, designer, QA tester, and campus coordinator is permanently credited
                right here on the DIU Sync wall.
              </p>
            </div>
          </div>

          {/* 6. Bottom CTA */}
          <div className="ct-cb">
            <div>
              <small>Open recruitment · All departments</small>
              <h2>Want to build with DIU Sync?</h2>
              <p>
                Whether you track routines, hunt bugs, design interfaces, or coordinate your
                department, beginners are welcome — grow real experience while helping thousands of
                students.
              </p>
              <div className="rl">
                {OPEN_ROLES.map((r) => (
                  <span key={r}>{r}</span>
                ))}
              </div>
            </div>
            <div className="bt">
              <Link className="ct-b" href={joinHref}>
                <Send className="i" />
                Contact team
              </Link>
              <Link className="ct-b" href="/bug">
                <Bug className="i" />
                Report an issue
              </Link>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

function ContributorSmallCard({ person }: { person: Contributor }) {
  const cardLinks = [
    person.githubUrl ? { href: person.githubUrl, label: "GitHub", icon: <GithubIcon /> } : null,
    person.linkedinUrl ? { href: person.linkedinUrl, label: "LinkedIn", icon: <LinkedinIcon /> } : null,
    person.portfolioUrl ? { href: person.portfolioUrl, label: "Portfolio", icon: <ExternalLink className="i" /> } : null,
    person.messageUrl ? { href: person.messageUrl, label: "Contact", icon: <Send className="i" /> } : null,
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];

  return (
    <article className="ct-c">
      <div className="ct-ct">
        <div className="ct-cw">
          <AvatarBlock person={person} />
        </div>
        <div style={{ minWidth: 0 }}>
          <h3>{person.name}</h3>
          <span className="ct-rl">
            {renderRoleIcon(person)}
            {person.role}
          </span>
        </div>
      </div>

      <div className="ct-tg">
        {person.department && (
          <span>
            <Briefcase className="i" />
            {person.department}
          </span>
        )}
        {person.batch && <span>{person.batch}</span>}
      </div>

      <div className="ct-fo">
        {cardLinks.map((lnk) => (
          <a
            key={lnk.label}
            href={lnk.href}
            aria-label={lnk.label}
            target={lnk.href.startsWith("http") ? "_blank" : undefined}
            rel={lnk.href.startsWith("http") ? "noopener noreferrer" : undefined}
          >
            {lnk.icon}
          </a>
        ))}
        <span className="ct-vf">
          <ShieldCheck className="i" />
          Verified
        </span>
      </div>
    </article>
  );
}
