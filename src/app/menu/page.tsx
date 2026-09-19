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
import { InstallPWAButton } from "@/components/InstallPWAButton";
import { TypoBackground } from "@/components/ui/TypoBackground";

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
    <div className="flex flex-col min-h-screen pb-24 relative overflow-hidden bg-background">
      <TypoBackground text="EXPLORE" />
      
      <div className="relative z-10 px-4">
        {/* Header */}
        <div className="pt-10 pb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/70">
              Explore
            </h1>
            <p className="text-sm text-muted-foreground mt-1 font-medium">Discover your academic tools</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-foreground/5 flex items-center justify-center border border-border/50 backdrop-blur-md shadow-lg">
            <GraduationCap className="h-6 w-6 text-foreground" />
          </div>
        </div>

        <div className="flex flex-col gap-5 mt-2">
          {/* Top Cards - Glassmorphism style instead of solid colors */}
          <div className="grid grid-cols-2 gap-4">
            {/* Notes */}
            <Link
              href="/notes"
              className="flex flex-col justify-between bg-foreground/[0.03] backdrop-blur-xl border border-border/30 rounded-[28px] p-5 h-36 relative overflow-hidden group shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:border-border/60 hover:bg-foreground/[0.05] active:scale-[0.98] transition-all duration-300"
            >
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-indigo-500/20 rounded-full blur-3xl group-hover:bg-indigo-500/30 transition-colors" />
              <div className="bg-indigo-500/10 w-12 h-12 rounded-2xl flex items-center justify-center border border-indigo-500/20 shadow-inner">
                <FileText className="text-indigo-500 h-6 w-6" />
              </div>
              <div>
                <span className="font-extrabold text-foreground text-lg">Notes</span>
                <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Your study materials</p>
              </div>
            </Link>

            {/* Faculty Info */}
            <Link
              href="/faculty"
              className="flex flex-col justify-between bg-foreground/[0.03] backdrop-blur-xl border border-border/30 rounded-[28px] p-5 h-36 relative overflow-hidden group shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:border-border/60 hover:bg-foreground/[0.05] active:scale-[0.98] transition-all duration-300"
            >
              <div className="absolute -right-6 -top-6 w-24 h-24 bg-amber-500/20 rounded-full blur-3xl group-hover:bg-amber-500/30 transition-colors" />
              <div className="bg-amber-500/10 w-12 h-12 rounded-2xl flex items-center justify-center border border-amber-500/20 shadow-inner">
                <Contact className="text-amber-500 h-6 w-6" />
              </div>
              <div>
                <span className="font-extrabold text-foreground text-lg leading-tight">Faculty</span>
                <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Teachers directory</p>
              </div>
            </Link>
          </div>

          {/* Attendance Banner - Premium gradient line style */}
          <Link
            href="#"
            className="relative bg-foreground/[0.03] backdrop-blur-xl border border-border/30 hover:border-border/60 hover:bg-foreground/[0.05] shadow-[0_8px_30px_rgb(0,0,0,0.04)] active:scale-[0.98] transition-all duration-300 rounded-[28px] p-5 flex items-center gap-5 overflow-hidden group"
          >
            <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-primary via-indigo-500 to-purple-500" />
            <div className="bg-primary/10 w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-primary/20 shadow-inner">
              <CheckCircle2 className="text-primary h-6 w-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-extrabold text-foreground text-base tracking-wide">Attendance Tracker</h3>
              <p className="text-muted-foreground text-xs mt-1 font-medium">Track your class and view statistics</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center">
               <ChevronRight className="text-muted-foreground h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* My Schedule Section */}
          <div className="mt-2">
            <h2 className="text-[13px] font-extrabold tracking-wider text-muted-foreground px-1 mb-4 uppercase">My Schedule</h2>
            <div className="bg-foreground/[0.03] backdrop-blur-xl border border-border/30 rounded-[28px] overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <Link href="/registered-courses" className="flex items-center gap-5 p-5 hover:bg-foreground/5 active:scale-[0.98] transition-all duration-300">
                <div className="bg-blue-500/10 p-3 rounded-2xl border border-blue-500/20 shadow-inner">
                  <ListTodo className="h-6 w-6 text-blue-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-extrabold text-foreground text-base tracking-wide">Registered Courses</h3>
                  <p className="text-muted-foreground text-xs mt-1 font-medium">Manage courses in your schedule</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center">
                   <ChevronRight className="text-muted-foreground h-4 w-4" />
                </div>
              </Link>
            </div>
          </div>

          {/* Dynamic Sections */}
          {menuSections.map((section) => (
            <div key={section.id} className="mt-2">
              <h2 className="text-[13px] font-extrabold tracking-wider text-muted-foreground px-1 mb-4 uppercase">
                {section.title}
              </h2>
              <div className="bg-foreground/[0.03] backdrop-blur-xl border border-border/30 rounded-[28px] overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col divide-y divide-border/20">
                {(!section.links || section.links.length === 0) ? (
                  <div className="p-5 text-sm text-muted-foreground italic font-medium">No links available.</div>
                ) : (
                  section.links.map((link) => {
                    const IconComponent = IconMap[link.iconName] || LinkIcon;
                    return (
                      <a
                        key={link.id}
                        href={link.url}
                        target={link.url.startsWith("http") ? "_blank" : undefined}
                        rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}
                        className="flex items-center gap-5 p-5 hover:bg-foreground/5 active:scale-[0.98] transition-all duration-300 group"
                      >
                        <div className={`p-3 rounded-2xl border border-foreground/5 shadow-inner ${link.colorCode} bg-opacity-10 bg-current`}>
                          <IconComponent className="h-6 w-6 opacity-90" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-extrabold text-foreground text-base tracking-wide">{link.title}</h3>
                          {link.description && (
                            <p className="text-muted-foreground text-xs mt-1 font-medium">{link.description}</p>
                          )}
                        </div>
                        <div className="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center">
                           <ChevronRight className="text-muted-foreground h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </a>
                    );
                  })
                )}
              </div>
            </div>
          ))}

          {/* PWA Download App Button */}
          <div className="mt-4">
            <InstallPWAButton />
          </div>
          
        </div>
      </div>
    </div>
  );
}
