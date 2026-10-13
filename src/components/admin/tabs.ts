import {
  FileText,
  LayoutDashboard,
  Palette,
  ScanSearch,
  Settings,
  Table2,
  Layers,
  Type,
  Menu,
  Grid,
  Database,
  Users,
  Building2,
  Hammer,
  Tag,
  ShieldCheck,
  Radio,
  Heart,
  LayoutTemplate,
  MessageSquare,
  MessageSquareHeart,
} from "lucide-react";
import type { AdminRole } from "@/lib/auth";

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
  { key: "feedback", label: "Feedback & Reviews", icon: MessageSquareHeart, section: "Community" },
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
  const defaultAllowed = ["dashboard", "routine", "documents", "versions", "faculty", "review", "feedback"];
  return defaultAllowed.includes(tabKey);
}

// Selectable tabs for permission assignment (excluding "users" which is governed by canManageAdmins)
export const PERMISSION_TABS = TABS.filter((t) => t.key !== "users");

// Grouped by section for clear UI organization
export const TABS_BY_SECTION = PERMISSION_TABS.reduce((acc, tab) => {
  const section = tab.section || "Other";
  if (!acc[section]) acc[section] = [];
  acc[section].push(tab);
  return acc;
}, {} as Record<string, typeof PERMISSION_TABS>);
