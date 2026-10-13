import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Palette,
  ScanSearch,
  Settings,
  Table2,
  Layers,
  Type,
  Menu,
  X,
  Activity,
  Grid,
  Database,
  Users,
  Building2,
  Hammer,
  Tag,
  ShieldCheck,
  ShieldAlert,
  Radio,
  Heart,
  LayoutTemplate,
  MessageSquare,
} from "lucide-react";
import type { User } from "firebase/auth";
import { adminAuth, type AdminRole } from "@/lib/auth";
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
import { BroadcastPanel } from "./BroadcastPanel";
import UsersPanel from "./UsersPanel";
import { BloodDonorsPanel } from "./BloodDonorsPanel";
import { CoursesPanel } from "./CoursesPanel";
import { CRManagerPanel } from "./CRManagerPanel";
import { AdminButton, Card, Panel, Stat } from "./ui";
import {
  useActiveVersionId,
  useDbValue,
  useDepartments,
  useDirectory,
  useDocuments,
  usePromotionRequests,
  useVersionsMeta,
} from "@/lib/db";
import { findDepartment, formatDeptName } from "@/lib/departments";
import { useAnalytics } from "@/lib/analytics";
import { aiProviderStatus } from "@/lib/ai.functions";
import { draftStore, useDraft } from "@/lib/admin-store";

export type TabItem = {
  key: string;
  label: string;
  icon: any;
  section?: string;
};

export const TABS: TabItem[] = [
  // Overview
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, section: "Overview" },
  { key: "documents", label: "Documents", icon: FileText, section: "Overview" },
  { key: "review", label: "AI Review", icon: ScanSearch, section: "Overview" },
  
  // Routine Data
  { key: "routine", label: "Routine Manager", icon: Table2, section: "Routine Data" },
  { key: "versions", label: "Versions", icon: Layers, section: "Routine Data" },
  { key: "parser", label: "Parser Library", icon: Grid, section: "Routine Data" },
  { key: "faculty", label: "Faculty Info", icon: Database, section: "Routine Data" },
  { key: "courses", label: "Course Mappings", icon: FileText, section: "Routine Data" },
  { key: "departments", label: "Departments", icon: Building2, section: "Routine Data" },
  
  // Content & Features
  { key: "contact", label: "Contact & Inbox", icon: MessageSquare, section: "Content & Features" },
  { key: "menu-manager", label: "Menu Manager", icon: Menu, section: "Content & Features" },
  { key: "footer", label: "Footer Manager", icon: LayoutTemplate, section: "Content & Features" },
  { key: "content", label: "Content", icon: Type, section: "Content & Features" },
  { key: "donors", label: "Blood Donors", icon: Heart, section: "Content & Features" },
  
  // Community
  { key: "contributors", label: "Contributors", icon: Users, section: "Community" },
  { key: "broadcasts", label: "Broadcasts", icon: Radio, section: "Community" },
  { key: "promotion", label: "Promotion", icon: Tag, section: "Community" },
  { key: "cr-manager", label: "CR Features", icon: ShieldCheck, section: "Community" },
  
  // System Admin
  { key: "users", label: "Admins & Users", icon: ShieldCheck, section: "System Admin" },
  { key: "appearance", label: "Appearance & SEO", icon: Palette, section: "System Admin" },
  { key: "maintenance", label: "Maintenance", icon: Hammer, section: "System Admin" },
  { key: "settings", label: "Settings", icon: Settings, section: "System Admin" },
];

export type TabKey = (typeof TABS)[number]["key"];

export const TAB_KEYS = TABS.map((tab) => tab.key) as readonly string[];

export function isTabKey(value: string): value is TabKey {
  return TAB_KEYS.includes(value);
}

export function isTabAllowed(tabKey: string, role: AdminRole | null): boolean {
  if (!role) return false;
  // Users & Admins page is strictly accessible if canManageAdmins is true
  if (tabKey === "users") {
    return !!role.canManageAdmins;
  }
  // Super admin has fullControl over all pages except users (which requires canManageAdmins)
  if (role.fullControl) {
    return true;
  }
  // If specific permissions are defined:
  if (Array.isArray(role.permissions) && role.permissions.length > 0) {
    return role.permissions.includes(tabKey);
  }
  // Default legacy fallback for regular admins without explicit permissions
  const defaultAllowed = ["dashboard", "routine", "documents", "versions", "faculty", "review"];
  return defaultAllowed.includes(tabKey);
}

export function AdminShell({ tab, user, role }: { tab: TabKey; user: User, role: AdminRole }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { draft, documentId } = useDraft();
  const { requests: promoRequests } = usePromotionRequests();
  const pendingPromoCount = (promoRequests || []).filter((r) => r.status === "pending").length;

  useEffect(() => {
    setMenuOpen(false);
  }, [tab]);

  const visibleTabs = TABS.filter((t) => isTabAllowed(t.key, role));

  const groupedTabs = visibleTabs.reduce((acc, tab) => {
    const section = tab.section || "Other";
    if (!acc[section]) acc[section] = [];
    acc[section].push(tab);
    return acc;
  }, {} as Record<string, typeof visibleTabs>);

  const nav = (
    <nav className="flex-1 space-y-4 overflow-y-auto pr-2 pb-4">
      {Object.entries(groupedTabs).map(([section, tabs]) => (
        <div key={section} className="space-y-1">
          <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground/70 mb-2">
            {section}
          </p>
          {tabs.map(({ key, label, icon: Icon }) => (
            <Link
              key={key}
              href={`/main/system/${key}`}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                tab === key 
                  ? "bg-primary text-primary-foreground shadow-sm" 
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <div className="flex items-center gap-3 truncate min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </div>
              {key === "promotion" && pendingPromoCount > 0 && (
                <span
                  className={`inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold rounded-full shrink-0 ${
                    tab === key
                      ? "bg-white text-primary"
                      : "bg-primary text-primary-foreground"
                  }`}
                  title={`${pendingPromoCount} pending request${pendingPromoCount > 1 ? "s" : ""}`}
                >
                  {pendingPromoCount}
                </span>
              )}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-secondary/40">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card p-4 lg:flex shadow-sm">
        <p className="px-2 text-sm font-bold tracking-tight">Control Room</p>
        <p className="truncate px-2 text-xs text-muted-foreground">{user.email}</p>
        <div className="mt-5 flex flex-1 flex-col overflow-hidden">{nav}</div>
        <div className="space-y-1.5 pt-1.5 mt-auto border-t border-border/50">
          <Link href="/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
            View public site
          </Link>
          <AdminButton variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground" onClick={() => void adminAuth.signOut()}>
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </AdminButton>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-30 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-card px-3 py-2 lg:hidden">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-lg border border-border p-2 hover:bg-secondary transition-colors"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="truncate text-sm font-semibold">
            {TABS.find((item) => item.key === tab)?.label}
          </span>
          <button
            type="button"
            aria-label="Sign out"
            onClick={() => void adminAuth.signOut()}
            className="rounded-lg border border-border p-2 hover:bg-secondary transition-colors text-destructive"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        {menuOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
            />
            <div className="absolute top-0 left-0 flex h-full w-64 max-w-[85%] flex-col bg-card p-4 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold tracking-tight">Control Room</span>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-border p-1.5 hover:bg-secondary transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 truncate text-xs text-muted-foreground">{user.email}</p>
              <div className="mt-5 flex flex-1 flex-col overflow-hidden">{nav}</div>
              <div className="pt-1.5 mt-auto border-t border-border/50">
                <Link
                  href="/"
                  className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                >
                  View public site
                </Link>
              </div>
            </div>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-5xl p-3 sm:p-6 lg:p-8">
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
                    href={`/admin?tab=${visibleTabs[0].key}`}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    Go to {visibleTabs[0].label}
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <>
              {tab === "dashboard" ? <Dashboard role={role} /> : null}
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
              {tab === "contact" ? <ContactPanel /> : null}
              {tab === "menu-manager" ? <MenuSectionsPanel /> : null}
              {tab === "footer" ? <FooterPanel /> : null}
              {tab === "content" ? <ContentPanel /> : null}
              {tab === "donors" ? <BloodDonorsPanel /> : null}
              {tab === "appearance" ? <AppearancePanel /> : null}
              {tab === "maintenance" ? <MaintenancePanel /> : null}
              {tab === "promotion" ? <PromotionPanel /> : null}
              {tab === "users" ? <UsersPanel /> : null}
              {tab === "broadcasts" ? <BroadcastPanel /> : null}
              {tab === "cr-manager" ? <CRManagerPanel /> : null}
              {tab === "settings" ? (
                <SettingsPanel email={user.email ?? ""} uid={user.uid} />
              ) : null}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function Dashboard({ role }: { role: AdminRole }) {
  const { departments: allDepartments } = useDepartments();
  const departments = allDepartments.filter(d => role.fullControl || role.departments?.includes(d.id));
  const [selected, setSelected] = useState<string | null>(null);
  
  // Need to ensure the default department is available if none selected
  const initialSelected = departments.find(d => d.id === selected) ? selected : (departments[0]?.id || null);
  const department = findDepartment(departments, initialSelected);
  
  const { versionId } = useActiveVersionId(department.id);
  const { versions } = useVersionsMeta(department.id);
  const { directory } = useDirectory(versionId);
  const { documents } = useDocuments();
  const analytics = useAnalytics();
  const { data: batchesNode } = useDbValue<Record<string, unknown>>(
    versionId ? `routines/versions/${versionId}/batches` : null,
  );

  let classCount = 0;
  if (batchesNode) {
    for (const batch of Object.values(batchesNode) as Record<string, unknown>[]) {
      const sections = (batch?.["sections"] ?? {}) as Record<string, { classes?: object }>;
      for (const section of Object.values(sections)) {
        classCount += Object.keys(section?.classes ?? {}).length;
      }
    }
  }

  const sectionCount = Object.values(directory).reduce(
    (total, sections) => total + sections.length,
    0,
  );
  const live = versions.find((version) => version.id === versionId);

  return (
    <Panel title="Dashboard" description="Live routine and visitor activity.">
      <div className="flex flex-wrap gap-2">
        {departments.length === 0 && (
          <p className="text-sm text-muted-foreground">You don't have access to any departments.</p>
        )}
        {departments.map((item) => (
          <button
            key={item.id}
            onClick={() => setSelected(item.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              item.id === department.id
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card hover:bg-secondary"
            }`}
          >
            {formatDeptName(item)}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total viewers" value={analytics.totalViews.toLocaleString()} />
        <Stat label="Viewers today" value={analytics.todayViews.toLocaleString()} />
        <Stat label="Unique people today" value={analytics.todayVisitors.toLocaleString()} />
        <Stat label="Reading right now" value={analytics.onlineNow.toLocaleString()} />
      </div>

      <Card>
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Activity className="h-4 w-4 text-primary" />
          Last 7 days
        </h2>
        {analytics.recent.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No visits recorded yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {analytics.recent.map((day) => {
              const max = Math.max(...analytics.recent.map((item) => item.views), 1);
              return (
                <li
                  key={day.date}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-xs"
                >
                  <span className="w-20 shrink-0 font-medium">{day.date}</span>
                  <span className="h-2 rounded-full bg-secondary">
                    <span
                      className="block h-2 rounded-full bg-primary"
                      style={{ width: `${Math.round((day.views / max) * 100)}%` }}
                    />
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {day.views} views · {day.visitors} people
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Batches" value={Object.keys(directory).length} />
        <Stat label="Sections" value={sectionCount} />
        <Stat label="Classes" value={classCount} />
        <Stat label="Documents" value={documents.length} />
      </div>

      <Card>
        <h2 className="text-sm font-semibold">Live routine</h2>
        <p className="mt-2 text-sm break-words text-muted-foreground">
          {live
            ? `${live.semester || live.id} — published ${new Date(live.uploadedAt).toLocaleString()} by ${live.uploadedBy}${live.hidden ? " (currently hidden from students)" : ""}`
            : "No routine is live yet. Upload an official document to publish one."}
        </p>
      </Card>
    </Panel>
  );
}

function SettingsPanel({ email, uid }: { email: string; uid: string }) {
  const [status, setStatus] = useState<string>("Checking...");

  useEffect(() => {
    aiProviderStatus()
      .then((result) =>
        setStatus(
          result.configured
            ? `Connected`
            : "Not configured — add an AI key to enable document extraction.",
        ),
      )
      .catch(() => setStatus("Unavailable"));
  }, []);

  return (
    <Panel title="Settings" description="Account and processing information.">
      <Card className="space-y-2 text-sm">
        <p className="break-words">
          <span className="text-muted-foreground">Signed in as: </span>
          <span className="font-semibold">{email}</span>
        </p>
        <p className="break-all">
          <span className="text-muted-foreground">Account ID: </span>
          <span className="font-mono text-xs">{uid}</span>
        </p>
        <p className="break-words flex items-center gap-2 flex-wrap">
          <span className="text-muted-foreground">Document reader: </span>
          <span className="font-semibold">{status}</span>
          {status === "Connected" && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary shadow-[0_0_10px_rgba(var(--primary),0.2)]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
              </span>
              Algorithmic Engine · Deterministic Core v3.0
            </span>
          )}
        </p>
      </Card>
      <Card>
        <h2 className="text-sm font-semibold">Change password</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A reset link will be sent to {email}.
        </p>
        <div className="mt-3">
          <AdminButton
            variant="ghost"
            onClick={() => void adminAuth.resetPassword(email)}
          >
            Send reset email
          </AdminButton>
        </div>
      </Card>
    </Panel>
  );
}
