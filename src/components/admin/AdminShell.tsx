"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ExternalLink,
  LogOut,
  Menu,
  Moon,
  Sun,
  ShieldAlert,
  Download,
} from "lucide-react";
import { useTheme } from "next-themes";
import type { User } from "firebase/auth";
import { adminAuth, type AdminRole } from "@/lib/auth";
import { useAnalytics } from "@/lib/analytics";
import { DocumentsPanel } from "./DocumentsPanel";
import { ReviewPanel } from "./ReviewPanel";
import { RoutineManagerPanel } from "./RoutineManagerPanel";
import { ContentPanel } from "./ContentPanel";
import { FooterPanel } from "./FooterPanel";
import { ContactPanel } from "./ContactPanel";
import { AppearancePanel } from "./AppearancePanel";
import { VersionsPanel } from "./VersionsPanel";
import { DepartmentsPanel } from "./DepartmentsPanel";
import { ParserLibraryPanel } from "./ParserLibrary";
import { MenuSectionsPanel } from "./MenuSectionsPanel";
import { FacultyPanel } from "./FacultyPanel";
import { ContributorsPanel } from "./ContributorsPanel";
import { MaintenancePanel } from "./MaintenancePanel";
import { PromotionPanel } from "./PromotionPanel";
import { CampaignPanel } from "./CampaignPanel";
import { BroadcastPanel } from "./BroadcastPanel";
import UsersPanel from "./UsersPanel";
import { BloodDonorsPanel } from "./BloodDonorsPanel";
import { CoursesPanel } from "./CoursesPanel";
import { CRManagerPanel } from "./CRManagerPanel";
import { FeedbackPanel } from "./FeedbackPanel";
import { SettingsPanel } from "./SettingsPanel";
import { SecurityPanel } from "./SecurityPanel";
import { NotesPanel } from "./NotesPanel";
import { DashboardPanel } from "./DashboardPanel";
import {
  useFeedbacks,
  usePromotionRequests,
  useSiteConfig,
} from "@/lib/db";
import { draftStore, useDraft } from "@/lib/admin-store";
import "./admin-dashboard.css";

export {
  TABS,
  TAB_KEYS,
  isTabKey,
  isTabAllowed,
  type TabItem,
  type TabKey,
} from "./tabs";
import { TABS, isTabAllowed, type TabKey } from "./tabs";

export function AdminShell({ tab, user, role }: { tab: TabKey; user: User; role: AdminRole }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const analytics = useAnalytics({ realtimeOnline: true });
  const { config } = useSiteConfig();
  const logoUrl = config.branding?.logoUrl || "/icon-192x192.png";
  const { draft, documentId } = useDraft();
  const { requests: promoRequests } = usePromotionRequests();
  const pendingPromoCount = (promoRequests || []).filter((r) => r.status === "pending").length;
  const { feedbacks } = useFeedbacks(false);
  const pendingFeedbackCount = (feedbacks || []).filter((f) => f.status === "pending").length;

  useEffect(() => {
    setMounted(true);
    const active = resolvedTheme || "dark";
    document.documentElement.setAttribute("data-theme", active);
    if (active === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
    }
  }, [resolvedTheme]);

  useEffect(() => {
    setMenuOpen(false);
  }, [tab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const visibleTabs = TABS.filter((t) => isTabAllowed(t.key, role));

  const groupedTabs = visibleTabs.reduce((acc, tabItem) => {
    const section = tabItem.section || "Other";
    if (!acc[section]) acc[section] = [];
    acc[section].push(tabItem);
    return acc;
  }, {} as Record<string, typeof visibleTabs>);

  return (
    <div className="diu-admin-app w-full min-h-screen">
      {/* 1:1 Sidebar */}
      <aside
        className={`diu-admin-sb ${menuOpen ? "on" : ""}`}
        id="sb"
        aria-label="Admin navigation"
      >
        <div className="diu-admin-bh">
          <div className="diu-admin-lg" title={config.branding?.siteName || "DIU Sync"}>
            <Image
              src={logoUrl}
              alt="DIU Sync Logo"
              width={40}
              height={40}
              unoptimized
              priority
              className="w-10 h-10 rounded-[12px] object-contain shrink-0"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const fb = e.currentTarget.parentElement?.querySelector(".diu-admin-lg-fallback");
                if (fb) (fb as HTMLElement).style.display = "grid";
              }}
            />
            <span className="diu-admin-lg-fallback" style={{ display: "none" }}>
              D
            </span>
          </div>
          <div>
            <b>Control Room</b>
            <small id="em" title={user.email || ""}>
              {user.email}
            </small>
          </div>
        </div>

        <nav className="diu-admin-nv" id="nv">
          {Object.entries(groupedTabs).map(([section, tabs]) => (
            <div key={section}>
              <div className="diu-admin-gl">{section}</div>
              {tabs.map(({ key, label, icon: Icon }) => (
                <Link
                  key={key}
                  href={`/main/system/${key}`}
                  className="diu-admin-ni"
                  aria-current={tab === key ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon className="diu-admin-i" />
                  <span className="truncate">{label}</span>
                  {key === "promotion" && pendingPromoCount > 0 && (
                    <span
                      className="diu-admin-badge"
                      title={`${pendingPromoCount} pending request${pendingPromoCount > 1 ? "s" : ""}`}
                    >
                      {pendingPromoCount}
                    </span>
                  )}
                  {key === "feedback" && pendingFeedbackCount > 0 && (
                    <span
                      className="diu-admin-badge"
                      title={`${pendingFeedbackCount} pending feedback${pendingFeedbackCount > 1 ? "s" : ""}`}
                    >
                      {pendingFeedbackCount}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="diu-admin-bf">
          <button
            type="button"
            className="diu-admin-install-btn text-blue-400 hover:text-blue-300"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("diusync:open-admin-install"));
              }
            }}
            title="Install DIUSync Admin App as standalone PWA"
          >
            <Download className="diu-admin-i" />
            <span>Install Admin App</span>
          </button>
          <Link href="/" target="_blank" rel="noopener noreferrer">
            <ExternalLink className="diu-admin-i" />
            <span>View public site</span>
          </Link>
          <button
            type="button"
            id="so"
            onClick={() => void adminAuth.signOut()}
          >
            <LogOut className="diu-admin-i" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Backdrop Scrim for mobile */}
      <div
        className={`diu-admin-scrim ${menuOpen ? "on" : ""}`}
        id="sc"
        onClick={() => setMenuOpen(false)}
      />

      {/* Main column */}
      <div className="diu-admin-mn">
        {/* 1:1 Sticky Top Header */}
        <div className="diu-admin-tp">
          <button
            type="button"
            className="diu-admin-ib diu-admin-mb"
            id="mb"
            aria-label="Open menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Menu className="diu-admin-i" />
          </button>

          <span className="diu-admin-live">
            <i />
            <span id="lv">
              {Number(analytics?.onlineNow || 0).toLocaleString("en-US")}
            </span>{" "}
            reading now
          </span>

          <button
            type="button"
            className="diu-admin-ib"
            id="th"
            aria-label="Toggle theme"
            onClick={() => {
              const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
              setTheme(nextTheme);
              document.documentElement.setAttribute("data-theme", nextTheme);
              if (nextTheme === "dark") {
                document.documentElement.classList.add("dark");
                document.documentElement.classList.remove("light");
              } else {
                document.documentElement.classList.remove("dark");
                document.documentElement.classList.add("light");
              }
            }}
          >
            {mounted && resolvedTheme === "dark" ? (
              <Sun className="diu-admin-i" />
            ) : (
              <Moon className="diu-admin-i" />
            )}
          </button>
        </div>

        {/* Content wrapper */}
        <main className="diu-admin-wrap">
          {!isTabAllowed(tab, role) ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-8 text-center max-w-lg mx-auto my-12">
              <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground">Access Restricted</h3>
              <p className="text-sm text-muted-foreground mt-2">
                You do not have permission to view the &ldquo;{TABS.find((t) => t.key === tab)?.label || tab}&rdquo; page. Please contact a Super Admin if you need access.
              </p>
              {visibleTabs.length > 0 && (
                <div className="mt-6">
                  <Link
                    href={`/main/system/${visibleTabs[0].key}`}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    Go to {visibleTabs[0].label}
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <>
              {tab === "dashboard" ? <DashboardPanel role={role} /> : null}
              {tab === "documents" ? (
                <DocumentsPanel
                  user={user}
                  role={role}
                  onDraft={(nextDraft, nextDocumentId) =>
                    draftStore.set(nextDraft, nextDocumentId)
                  }
                />
              ) : null}
              {tab === "review" ? (
                <ReviewPanel
                  key={draft ? "draft" : "empty"}
                  draft={draft}
                  documentId={documentId}
                  userLabel={user.email ?? user.uid}
                  onPublished={() => draftStore.clear()}
                  onDiscard={() => draftStore.clear()}
                />
              ) : null}
              {tab === "routine" ? <RoutineManagerPanel role={role} /> : null}
              {tab === "versions" ? <VersionsPanel /> : null}
              {tab === "parser" ? <ParserLibraryPanel /> : null}
              {tab === "faculty" ? <FacultyPanel role={role} /> : null}
              {tab === "courses" ? <CoursesPanel /> : null}
              {tab === "departments" ? <DepartmentsPanel /> : null}
              {tab === "contributors" ? <ContributorsPanel /> : null}
              {tab === "feedback" ? <FeedbackPanel userEmail={user.email ?? ""} /> : null}
              {tab === "contact" ? <ContactPanel /> : null}
              {tab === "menu-manager" ? <MenuSectionsPanel /> : null}
              {tab === "footer" ? <FooterPanel /> : null}
              {tab === "notes" ? <NotesPanel /> : null}
              {tab === "content" ? <ContentPanel /> : null}
              {tab === "donors" ? <BloodDonorsPanel /> : null}
              {tab === "appearance" ? <AppearancePanel /> : null}
              {tab === "maintenance" ? <MaintenancePanel /> : null}
              {tab === "promotion" ? <PromotionPanel /> : null}
              {tab === "campaign" || (tab as string) === "campaing" ? <CampaignPanel /> : null}
              {tab === "users" ? <UsersPanel /> : null}
              {tab === "broadcasts" ? <BroadcastPanel /> : null}
              {tab === "cr-manager" ? <CRManagerPanel /> : null}
              {tab === "settings" ? (
                <SettingsPanel email={user.email ?? ""} uid={user.uid} />
              ) : null}
              {tab === "security" ? (
                <SecurityPanel email={user.email ?? ""} uid={user.uid} />
              ) : null}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
