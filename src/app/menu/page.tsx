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
    <div className="flex flex-col min-h-screen pb-24 bg-background">
      {/* Header */}
      <div className="px-5 pt-10 pb-6 flex items-center justify-between sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/10">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Explore</h1>
          <p className="text-sm text-muted-foreground font-medium mt-0.5">Quick access to everything</p>
        </div>
        <div className="h-10 w-10 rounded-[14px] bg-primary/10 flex items-center justify-center border border-primary/20 shadow-inner">
          <LayoutDashboard className="h-5 w-5 text-primary" />
        </div>
      </div>

      <div className="px-5 flex flex-col gap-8 mt-6">
        
        {/* Top Bento Box Section */}
        <div>
          <h2 className="text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground mb-3 pl-1">Dashboard</h2>
          
          <div className="grid grid-cols-2 gap-3">
            {/* Notes */}
            <Link
              href="/notes"
              className="col-span-1 flex flex-col justify-between bg-card/40 backdrop-blur-xl border border-border/40 rounded-[24px] p-4 h-[120px] relative overflow-hidden group shadow-sm hover:shadow-md hover:border-indigo-500/30 transition-all active:scale-[0.98]"
            >
              <div className="absolute -right-4 -top-4 w-20 h-20 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-colors" />
              <div className="bg-background/80 w-10 h-10 rounded-[14px] flex items-center justify-center border border-border/50 shadow-sm relative z-10">
                <FileText className="text-indigo-500 h-5 w-5" />
              </div>
              <div className="relative z-10">
                <span className="font-bold text-foreground text-sm block">Notes</span>
                <span className="text-[10px] text-muted-foreground font-medium">Your personal docs</span>
              </div>
            </Link>

            {/* Faculty Info */}
            <Link
              href="/faculty"
              className="col-span-1 flex flex-col justify-between bg-card/40 backdrop-blur-xl border border-border/40 rounded-[24px] p-4 h-[120px] relative overflow-hidden group shadow-sm hover:shadow-md hover:border-amber-500/30 transition-all active:scale-[0.98]"
            >
              <div className="absolute -right-4 -top-4 w-20 h-20 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-colors" />
              <div className="bg-background/80 w-10 h-10 rounded-[14px] flex items-center justify-center border border-border/50 shadow-sm relative z-10">
                <Contact className="text-amber-500 h-5 w-5" />
              </div>
              <div className="relative z-10">
                <span className="font-bold text-foreground text-sm block">Faculty</span>
                <span className="text-[10px] text-muted-foreground font-medium">Find teachers</span>
              </div>
            </Link>

            {/* Attendance Banner */}
            <Link
              href="#"
              className="col-span-2 relative bg-card/40 backdrop-blur-xl border border-border/40 hover:border-emerald-500/30 hover:shadow-md active:scale-[0.98] transition-all rounded-[24px] p-4 flex items-center gap-4 overflow-hidden group shadow-sm"
            >
              <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-colors" />
              
              <div className="bg-background/80 w-12 h-12 rounded-[16px] flex items-center justify-center border border-border/50 shadow-sm relative z-10 shrink-0">
                <CheckCircle2 className="text-emerald-500 h-6 w-6" />
              </div>
              
              <div className="flex-1 relative z-10">
                <h3 className="font-bold text-foreground text-sm">Attendance Tracker</h3>
                <p className="text-muted-foreground text-[11px] font-medium mt-0.5">Track your class stats</p>
              </div>
              
              <div className="w-8 h-8 rounded-full bg-background/50 flex items-center justify-center relative z-10 group-hover:bg-background border border-border/30 transition-colors">
                <ChevronRight className="text-muted-foreground h-4 w-4 group-hover:text-foreground transition-colors" />
              </div>
            </Link>
          </div>
        </div>

        {/* My Schedule Section */}
        <div>
          <h2 className="text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground mb-3 pl-1">Academics</h2>
          <div className="flex flex-col gap-2">
            <Link 
              href="/registered-courses" 
              className="group flex items-center gap-4 p-4 rounded-[24px] bg-card/30 backdrop-blur-lg border border-border/30 hover:border-blue-500/30 hover:bg-card/60 transition-all active:scale-[0.98] shadow-sm hover:shadow-md"
            >
              <div className="bg-blue-500/10 p-3 rounded-[16px] border border-blue-500/20 group-hover:bg-blue-500/20 transition-colors">
                <ListTodo className="h-5 w-5 text-blue-500" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-foreground text-[14px]">Registered Courses</h3>
                <p className="text-muted-foreground text-[11px] font-medium mt-0.5">Manage courses in your schedule</p>
              </div>
              <ChevronRight className="text-muted-foreground/50 h-4 w-4 group-hover:text-foreground transition-colors group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {/* Dynamic Sections */}
        {menuSections.map((section) => (
          <div key={section.id}>
            <h2 className="text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground mb-3 pl-1">
              {section.title}
            </h2>
            <div className="flex flex-col gap-2">
              {(!section.links || section.links.length === 0) ? (
                <div className="p-4 text-xs text-muted-foreground italic bg-secondary/20 rounded-[20px] text-center border border-border/20">
                  No links available.
                </div>
              ) : (
                section.links.map((link) => {
                  const IconComponent = IconMap[link.iconName] || LinkIcon;
                  return (
                    <a
                      key={link.id}
                      href={link.url}
                      target={link.url.startsWith("http") ? "_blank" : undefined}
                      rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="group flex items-center gap-4 p-4 rounded-[24px] bg-card/30 backdrop-blur-lg border border-border/30 hover:border-primary/20 hover:bg-card/60 transition-all active:scale-[0.98] shadow-sm hover:shadow-md"
                    >
                      <div className={`p-3 rounded-[16px] border border-border/10 transition-colors ${link.colorCode.replace('bg-', 'bg-opacity-10 bg-').replace('text-', 'text-')}`}>
                         {/* Fallback to primary styling if color code parsing isn't perfect */}
                        <div className="bg-primary/10 absolute inset-0 rounded-[16px] opacity-0 group-hover:opacity-100 transition-opacity -z-10" />
                        <IconComponent className={`h-5 w-5 ${link.colorCode.includes('text-') ? link.colorCode.split(' ').find(c => c.startsWith('text-')) : 'text-primary'}`} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-foreground text-[14px]">{link.title}</h3>
                        {link.description && (
                          <p className="text-muted-foreground text-[11px] font-medium mt-0.5">{link.description}</p>
                        )}
                      </div>
                      <ChevronRight className="text-muted-foreground/50 h-4 w-4 group-hover:text-foreground transition-colors group-hover:translate-x-1" />
                    </a>
                  );
                })
              )}
            </div>
          </div>
        ))}

        {/* App Install Area */}
        <div className="mt-4 mb-8">
          <InstallPWAButton />
        </div>
        
      </div>
    </div>
  );
}
