"use client";

import Link from "next/link";
import {
  FileText,
  UserCheck,
  Contact,
  CheckCircle2,
  ChevronRight,
  ListTodo,
  GraduationCap,
  Network,
  Building2,
  BookOpen,
  FileQuestion,
  FileSearch,
  Link as LinkIcon,
  Library,
  Calendar,
  CheckSquare,
  MapPin,
  Video,
  LayoutDashboard,
  Database,
  Globe,
  Briefcase,
  MessagesSquare,
} from "lucide-react";
import { useMenuSections } from "@/lib/db";

// Helper to map string icon names to Lucide components
const IconMap: Record<string, any> = {
  GraduationCap, Network, Building2, BookOpen, FileQuestion, 
  FileSearch, Link: LinkIcon, Library, Calendar, CheckSquare, 
  ListTodo, MapPin, Video, LayoutDashboard, Database, 
  Globe, Briefcase, MessagesSquare
};

export default function MenuPage() {
  const { menuSections } = useMenuSections();

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground pb-24">
      {/* Header */}
      <div className="px-6 pt-10 pb-4 flex items-center justify-between">
        <h1 className="text-xl font-extrabold tracking-tight">Explore</h1>
        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
          <GraduationCap className="h-4 w-4 text-primary" />
        </div>
      </div>

      <div className="px-4 flex flex-col gap-6 mt-2">
        {/* Top Cards - Glassmorphism style instead of solid colors */}
        <div className="grid grid-cols-3 gap-3">
          {/* Notes */}
          <Link
            href="/notes"
            className="flex flex-col justify-between bg-card border border-border/50 rounded-2xl p-3 h-28 relative overflow-hidden group shadow-sm hover:border-primary/50 transition-colors"
          >
            <div className="absolute -right-4 -top-4 w-16 h-16 bg-indigo-500/10 rounded-full blur-xl group-hover:bg-indigo-500/20 transition-colors" />
            <div className="bg-indigo-500/10 w-9 h-9 rounded-xl flex items-center justify-center border border-indigo-500/20">
              <FileText className="text-indigo-500 h-4 w-4" />
            </div>
            <span className="font-semibold text-foreground text-xs">Notes</span>
          </Link>

          {/* CR Info List */}
          <Link
            href="#"
            className="flex flex-col justify-between bg-card border border-border/50 rounded-2xl p-3 h-28 relative overflow-hidden group shadow-sm hover:border-primary/50 transition-colors"
          >
            <div className="absolute -right-4 -top-4 w-16 h-16 bg-emerald-500/10 rounded-full blur-xl group-hover:bg-emerald-500/20 transition-colors" />
            <div className="bg-emerald-500/10 w-9 h-9 rounded-xl flex items-center justify-center border border-emerald-500/20">
              <UserCheck className="text-emerald-500 h-4 w-4" />
            </div>
            <span className="font-semibold text-foreground text-xs leading-tight">CR Info</span>
          </Link>

          {/* Faculty Info */}
          <Link
            href="/faculty"
            className="flex flex-col justify-between bg-card border border-border/50 rounded-2xl p-3 h-28 relative overflow-hidden group shadow-sm hover:border-primary/50 transition-colors"
          >
            <div className="absolute -right-4 -top-4 w-16 h-16 bg-amber-500/10 rounded-full blur-xl group-hover:bg-amber-500/20 transition-colors" />
            <div className="bg-amber-500/10 w-9 h-9 rounded-xl flex items-center justify-center border border-amber-500/20">
              <Contact className="text-amber-500 h-4 w-4" />
            </div>
            <span className="font-semibold text-foreground text-xs leading-tight">Faculty</span>
          </Link>
        </div>

        {/* Attendance Banner - Premium gradient line style */}
        <Link
          href="#"
          className="relative bg-card border border-border/50 hover:border-primary/40 transition-colors rounded-2xl p-4 flex items-center gap-4 overflow-hidden group"
        >
          <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-primary to-purple-500" />
          <div className="bg-primary/10 w-10 h-10 rounded-full flex items-center justify-center shrink-0">
            <CheckCircle2 className="text-primary h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-foreground text-sm">Attendance Tracker</h3>
            <p className="text-muted-foreground text-[11px] mt-0.5">Track your class and view statistics</p>
          </div>
          <ChevronRight className="text-muted-foreground h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </Link>

        {/* My Schedule Section */}
        <div className="mt-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1 mb-3">My Schedule</h2>
          <div className="bg-card border border-border/50 rounded-2xl overflow-hidden shadow-sm">
            <Link href="/registered-courses" className="flex items-center gap-4 p-4 hover:bg-secondary/40 transition-colors">
              <div className="bg-blue-500/10 p-2 rounded-lg">
                <ListTodo className="h-5 w-5 text-blue-500" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground text-[14px]">Registered Courses</h3>
                <p className="text-muted-foreground text-[11px] mt-0.5">Manage courses in your schedule</p>
              </div>
              <ChevronRight className="text-border h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Dynamic Sections (replaces Academic Tools) */}
        {menuSections.map((section) => (
          <div key={section.id} className="mt-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1 mb-3">
              {section.title}
            </h2>
            <div className="bg-card border border-border/50 rounded-2xl overflow-hidden shadow-sm flex flex-col divide-y divide-border/50">
              {(!section.links || section.links.length === 0) ? (
                <div className="p-4 text-xs text-muted-foreground italic">No links available.</div>
              ) : (
                section.links.map((link) => {
                  const IconComponent = IconMap[link.iconName] || LinkIcon;
                  return (
                    <a
                      key={link.id}
                      href={link.url}
                      target={link.url.startsWith("http") ? "_blank" : undefined}
                      rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="flex items-center gap-4 p-4 hover:bg-secondary/40 transition-colors"
                    >
                      <div className={`p-2 rounded-lg ${link.colorCode}`}>
                        <IconComponent className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground text-[14px]">{link.title}</h3>
                        {link.description && (
                          <p className="text-muted-foreground text-[11px] mt-0.5">{link.description}</p>
                        )}
                      </div>
                      <ChevronRight className="text-border h-4 w-4" />
                    </a>
                  );
                })
              )}
            </div>
          </div>
        ))}
        
      </div>
    </div>
  );
}
