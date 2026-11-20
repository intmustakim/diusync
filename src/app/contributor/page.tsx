"use client";

import { useMemo, useState } from "react";
import { Crown, GraduationCap, Code2 } from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { useSiteConfig, useContributors } from "@/lib/db";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { SiteFooter } from "@/components/SiteFooter";
import { ContributorsHeader } from "@/components/contributor/ContributorsHeader";
import { StatsRow } from "@/components/contributor/StatsRow";
import { FilterToolbar, type ContributorTab } from "@/components/contributor/FilterToolbar";
import { LeadCard } from "@/components/contributor/LeadCard";
import { PersonCard } from "@/components/contributor/PersonCard";
import { InfoTrio } from "@/components/contributor/InfoTrio";
import { GetInvolvedCta } from "@/components/contributor/GetInvolvedCta";
import type { Contributor } from "@/lib/types";
import "../contributors/contributors.css";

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

export default function ContributorPage() {
  useTrackVisit();
  const { loading: configLoading } = useSiteConfig();
  const { contributors, loading: contributorsLoading } = useContributors();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<ContributorTab>("all");

  const isLoading = useMinLoadingTime(configLoading || contributorsLoading);

  // Active contributors (use DB contributors if any, otherwise fallback to defaults)
  const activeContributors = useMemo(() => {
    const pool =
      contributors && contributors.length > 0
        ? contributors
        : DEFAULT_FALLBACK_CONTRIBUTORS;
    return pool.filter((c) => c.active !== false);
  }, [contributors]);

  // Categorized groups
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

  // Filter helper
  const filterList = (list: Contributor[]) => {
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter((c) => {
      const matchName = c.name?.toLowerCase().includes(q);
      const matchRole = c.role?.toLowerCase().includes(q);
      const matchDept = c.department?.toLowerCase().includes(q);
      const matchBatch = c.batch?.toLowerCase().includes(q);
      const matchDesig = c.designation?.toLowerCase().includes(q);
      const matchDesc = c.description?.toLowerCase().includes(q);
      const matchQuote = c.quote?.toLowerCase().includes(q);
      return (
        matchName ||
        matchRole ||
        matchDept ||
        matchBatch ||
        matchDesig ||
        matchDesc ||
        matchQuote
      );
    });
  };

  // Filtered groups based on activeTab and searchQuery
  const filteredLeads = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "leads") return [];
    return filterList(leads);
  }, [leads, activeTab, searchQuery]);

  const filteredAdvisors = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "advisors") return [];
    return filterList(advisors);
  }, [advisors, activeTab, searchQuery]);

  const filteredTeam = useMemo(() => {
    if (activeTab !== "all" && activeTab !== "team") return [];
    return filterList(team);
  }, [team, activeTab, searchQuery]);

  const hasResults =
    filteredLeads.length > 0 ||
    filteredAdvisors.length > 0 ||
    filteredTeam.length > 0;

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="contributors-page flex-1 w-full pb-16">
        <div className="w">
          {/* 1) Page Header */}
          <ContributorsHeader />

          {/* 2) Stats Row */}
          <StatsRow
            totalCount={activeContributors.length}
            leadsCount={leads.length}
            advisorsCount={advisors.length}
          />

          {/* 3) Filter Toolbar */}
          <FilterToolbar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            counts={{
              all: activeContributors.length,
              leads: leads.length,
              advisors: advisors.length,
              team: team.length,
            }}
          />

          {/* 4) Contributor Groups */}
          <div id="out">
            {hasResults ? (
              <>
                {/* Project Leads */}
                {filteredLeads.length > 0 && (
                  <section className="gp">
                    <div className="cg-title">
                      <i>
                        <Crown className="w-[18px] h-[18px]" />
                      </i>
                      Project leads &amp; architects
                    </div>
                    <div className="grid gap-4">
                      {filteredLeads.map((person) => (
                        <LeadCard key={person.id} person={person} />
                      ))}
                    </div>
                  </section>
                )}

                {/* Advisors & Mentors */}
                {filteredAdvisors.length > 0 && (
                  <section className="gp">
                    <div className="cg-title">
                      <i>
                        <GraduationCap className="w-[18px] h-[18px]" />
                      </i>
                      Advisors &amp; mentors
                    </div>
                    <div className="pg">
                      {filteredAdvisors.map((person) => (
                        <PersonCard key={person.id} person={person} />
                      ))}
                    </div>
                  </section>
                )}

                {/* Contributors & Ambassadors */}
                {filteredTeam.length > 0 && (
                  <section className="gp">
                    <div className="cg-title">
                      <i>
                        <Code2 className="w-[18px] h-[18px]" />
                      </i>
                      Contributors &amp; ambassadors
                    </div>
                    <div className="pg">
                      {filteredTeam.map((person) => (
                        <PersonCard key={person.id} person={person} />
                      ))}
                    </div>
                  </section>
                )}
              </>
            ) : (
              <div className="em">
                No contributors found. Try a different name or filter.
              </div>
            )}
          </div>

          {/* 5) Info Trio */}
          <InfoTrio />

          {/* 6) Get Involved CTA */}
          <GetInvolvedCta />
        </div>
      </main>

      {/* Shared Footer */}
      <SiteFooter />
    </div>
  );
}
