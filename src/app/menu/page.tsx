"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, get } from "firebase/database";

import Link from "next/link";
import {
  // Academics & Tools
  GraduationCap, BookOpen, Library, FileText, FileQuestion, FileSearch,
  CheckSquare, ListTodo, Calendar, LayoutDashboard,
  // Organization & Tech
  Building2, Network, Database, Globe, Briefcase, Server, Cloud,
  Monitor, Smartphone, Laptop, Video,
  // Social & Communication
  MessagesSquare, MessageCircle, Mail, Phone,
  // UI & Utility
  Link as LinkIcon, MapPin, Map, Navigation, Heart, Star, Award, Shield, Zap,
  Coffee, Music, Camera, Image, Settings, ShoppingCart, Calculator, Droplet, Activity,
  // Other menu page specific
  Compass, UserCheck, Contact, CheckCircle2, ChevronRight, ShieldCheck, Users
} from "lucide-react";
import { 
  Drawer, 
  DrawerContent, 
  DrawerTrigger, 
  DrawerTitle, 
  DrawerClose
} from "@/components/ui/drawer";
import { 
  FaFacebook, FaInstagram, FaTwitter, FaLinkedin, FaGithub, 
  FaYoutube, FaDiscord, FaTwitch, FaSlack, FaTrello, FaFigma 
} from "react-icons/fa";
import NextImage from "next/image";
import { useMenuSections, useSiteConfig } from "@/lib/db";
import { InstallPWAButton } from "@/components/InstallPWAButton";
import { motion } from "framer-motion";
import { usePersonalization } from "@/hooks/use-personalization";

const IconMap: Record<string, any> = {
  GraduationCap, BookOpen, Library, FileText, FileQuestion, FileSearch,
  CheckSquare, ListTodo, Calendar, LayoutDashboard,
  Building2, Network, Database, Globe, Briefcase, Server, Cloud,
  Monitor, Smartphone, Laptop, Video,
  MessagesSquare, MessageCircle, Mail, Phone,
  Link: LinkIcon, MapPin, Map, Navigation, Heart, Star, Award, Shield, Zap,
  Coffee, Music, Camera, Image, Settings, ShoppingCart, Calculator, Droplet, Activity,
  // Social Media
  Facebook: FaFacebook, Instagram: FaInstagram, Twitter: FaTwitter,
  Linkedin: FaLinkedin, Github: FaGithub, Youtube: FaYoutube,
  Discord: FaDiscord, Twitch: FaTwitch, Slack: FaSlack, 
  Trello: FaTrello, Figma: FaFigma
};

export default function MenuPage() {
  const { menuSections } = useMenuSections();
  const { config } = useSiteConfig();
  const { facultyTeacherId } = usePersonalization();

  const [crStatus, setCrStatus] = useState<"none" | "pending" | "approved">("none");
  const [isOuterDrawerOpen, setIsOuterDrawerOpen] = useState(false);

  useEffect(() => {
    let isActive = true;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        if (isActive) setCrStatus("none");
        return;
      }

      const cacheKey = `diusync_cr_status_${(user.email || user.uid).toLowerCase()}`;
      try {
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as { status?: "none" | "pending" | "approved"; ts?: number };
          if (parsed?.status && typeof parsed.ts === "number" && Date.now() - parsed.ts < 120_000) {
            if (isActive) setCrStatus(parsed.status);
            return;
          }
        }
      } catch {
        // Ignore storage errors
      }

      void get(ref(db, "crRequests"))
        .then((snapshot) => {
          if (!isActive) return;
          let nextStatus: "none" | "pending" | "approved" = "none";
          if (snapshot.exists()) {
            const data = snapshot.val();
            const reqs = Object.values(data) as any[];
            const myReq = reqs.find(
              (r) =>
                (r?.userEmail || r?.email || "").toLowerCase() ===
                (user.email || "").toLowerCase()
            );
            if (myReq?.status) {
              nextStatus = myReq.status;
            }
          }
          setCrStatus(nextStatus);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ status: nextStatus, ts: Date.now() }));
          } catch {
            // Ignore storage errors
          }
        })
        .catch((err) => {
          console.warn("Menu crRequests fetch error:", err);
        });
    });
    return () => {
      isActive = false;
      unsubscribeAuth();
    };
  }, []);

  const renderLoginButton = () => {
    if (facultyTeacherId) {
      return (
        <Link href="/faculty/dashboard" className="flex-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-4 shadow-xs active:scale-95 transition-all duration-200 flex items-center gap-3 w-full text-left hover:border-foreground/30">
          <div className="w-10 h-10 rounded-[12px] bg-secondary border border-border flex items-center justify-center shrink-0 text-foreground">
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <h3 className="font-display font-bold text-foreground text-sm leading-tight">
              Dashboard
            </h3>
            <p className="text-[10px] text-muted-foreground font-medium truncate">Faculty</p>
          </div>
        </Link>
      );
    }
    
    if (crStatus === "approved") {
      return (
        <Link href="/profile" className="flex-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-4 shadow-xs active:scale-95 transition-all duration-200 flex items-center gap-3 w-full text-left hover:border-foreground/30">
          <div className="w-10 h-10 rounded-[12px] bg-secondary border border-border flex items-center justify-center shrink-0 text-foreground">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <h3 className="font-display font-bold text-foreground text-sm leading-tight">
              Profile
            </h3>
            <p className="text-[10px] text-muted-foreground font-medium truncate">Class Representative</p>
          </div>
        </Link>
      );
    }

    if (crStatus === "pending") {
      return (
        <Link href="/crs" className="flex-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-4 shadow-xs active:scale-95 transition-all duration-200 flex items-center gap-3 w-full text-left hover:border-foreground/30">
          <div className="w-10 h-10 rounded-[12px] bg-secondary border border-border flex items-center justify-center shrink-0 text-foreground">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <h3 className="font-display font-bold text-foreground text-sm leading-tight">
              Status
            </h3>
            <p className="text-[10px] text-muted-foreground font-medium truncate">Pending Approval</p>
          </div>
        </Link>
      );
    }

    return (
      <button onClick={() => setIsOuterDrawerOpen(true)} className="flex-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-4 shadow-xs active:scale-95 transition-all duration-200 flex items-center gap-3 w-full text-left hover:border-foreground/30">
        <div className="w-10 h-10 rounded-[12px] bg-secondary border border-border flex items-center justify-center shrink-0 text-foreground">
          <UserCheck className="w-5 h-5" />
        </div>
        <div className="text-left flex-1 min-w-0">
          <h3 className="font-display font-bold text-foreground text-sm leading-tight">
            Login
          </h3>
          <p className="text-[10px] text-muted-foreground font-medium truncate">Faculty or CR</p>
        </div>
      </button>
    );
  };

  return (
    <div className="flex flex-col min-h-screen w-full items-center bg-[var(--bg)] text-[var(--fg)] relative">
      <main id="top" className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-16">
        {/* Header */}
        <div className="pb-6 border-b border-[var(--border)] flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--sub)] px-3 py-1 text-xs font-semibold text-[var(--fg)] shadow-xs mb-2">
              <Compass className="h-3.5 w-3.5" />
              <span>Campus navigation</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
              Explore DIUSync
            </h1>
            <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">Discover campus utilities, academic tools, and faculty directories.</p>
          </div>
        </div>

        <div className="flex flex-col gap-4 mt-6">
          {/* Bento Grid - Top Section */}
          <div className="grid grid-cols-2 gap-3">
            {/* Notes */}
            <Link
              href="/notes"
              className="group relative overflow-hidden rounded-[18px] bg-[var(--card)] border border-[var(--border)] p-5 shadow-xs active:scale-95 transition-all duration-200 hover:border-[var(--fg)]/30"
            >
              <div className="w-12 h-12 rounded-[12px] bg-[var(--sub)] border border-[var(--border)] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform duration-200 text-[var(--fg)]">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="font-display font-bold text-[var(--fg)] text-lg leading-none">Notes</h3>
              <p className="text-xs font-medium text-[var(--muted)] mt-1.5">Your thoughts</p>
            </Link>

            {/* Faculty Options */}
            <div className="flex flex-col gap-3 h-full">
              {renderLoginButton()}

              {/* Directories */}
              <div className="flex gap-3 flex-1">
                <Link
                  href="/cr-info"
                  className="flex-1 group relative overflow-hidden rounded-[18px] bg-[var(--card)] border border-[var(--border)] p-3 shadow-xs active:scale-95 transition-all duration-200 flex flex-col justify-center items-center gap-2 hover:border-[var(--fg)]/30"
                >
                  <div className="w-8 h-8 rounded-[8px] bg-[var(--sub)] border border-[var(--border)] flex shrink-0 items-center justify-center group-hover:scale-105 transition-transform duration-200 text-[var(--fg)]">
                    <Users className="h-4 w-4" />
                  </div>
                  <div className="text-center min-w-0">
                    <h3 className="font-display font-bold text-[var(--fg)] text-xs leading-tight truncate">CR Info</h3>
                    <p className="text-[10px] font-medium text-[var(--muted)] mt-0.5 truncate">Directory</p>
                  </div>
                </Link>

              <Link
                href="/faculty"
                className="flex-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-3 shadow-xs active:scale-95 transition-all duration-200 flex flex-col justify-center items-center gap-2 hover:border-foreground/30"
              >
                <div className="w-8 h-8 rounded-[8px] bg-secondary border border-border flex shrink-0 items-center justify-center group-hover:scale-105 transition-transform duration-200 text-foreground">
                  <Contact className="h-4 w-4" />
                </div>
                <div className="text-center min-w-0">
                  <h3 className="font-display font-bold text-foreground text-[12px] leading-tight truncate">Faculty</h3>
                  <p className="text-[9px] font-medium text-muted-foreground mt-0.5 truncate">Directory</p>
                </div>
              </Link>
            </div>
          </div>

          {/* Row 1: Attendance Tracker (1 col) */}
          <Link
            href="/attendance"
            className="col-span-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-4 sm:p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-200 hover:border-foreground/30 shadow-xs"
          >
            <div className="flex items-center gap-3 sm:gap-4 relative z-10 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[12px] bg-secondary border border-border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200 text-foreground">
                <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-foreground text-sm sm:text-base leading-tight truncate">Attendance</h3>
                <p className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mt-0.5 truncate">Track performance</p>
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-[8px] bg-secondary border border-border flex items-center justify-center text-foreground relative z-10 shrink-0 ml-1">
              <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>

          {/* Row 1: Registered Courses (1 col) */}
          <Link
            href="/registered-courses"
            className="col-span-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-4 sm:p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-200 hover:border-foreground/30 shadow-xs"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[12px] bg-secondary border border-border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200 text-foreground">
                <ListTodo className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-foreground text-sm sm:text-base leading-tight truncate">My Courses</h3>
                <p className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mt-0.5 truncate">Manage schedule</p>
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-[8px] bg-secondary border border-border flex items-center justify-center text-foreground shrink-0 ml-1">
              <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
          
          {/* Row 2: Transport Schedule (1 col) */}
          <Link
            href="/transport"
            className="col-span-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-4 sm:p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-200 hover:border-foreground/30 shadow-xs"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[12px] bg-secondary border border-border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200 text-foreground">
                <Map className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-foreground text-sm sm:text-base leading-tight truncate">Transport</h3>
                <p className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mt-0.5 truncate">Bus schedule</p>
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-[8px] bg-secondary border border-border flex items-center justify-center text-foreground shrink-0 ml-1">
              <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>

          {/* Row 2: Support & Feedback (1 col) */}
          <Link
            href="/feedback"
            className="col-span-1 group relative overflow-hidden rounded-[18px] bg-card border border-border p-4 sm:p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-200 hover:border-foreground/30 shadow-xs"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[12px] bg-secondary border border-border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200 text-foreground">
                <Heart className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-foreground text-sm sm:text-base leading-tight truncate">Feedback</h3>
                <p className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mt-0.5 truncate">Help desk</p>
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-[8px] bg-secondary border border-border flex items-center justify-center text-foreground shrink-0 ml-1">
              <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        </div>

        {/* Dynamic Sections */}
        <div className="mt-4 flex flex-col gap-6">
          {menuSections.map((section, sIdx) => (
            <motion.div 
              key={section.id} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: sIdx * 0.1 }}
            >
              <div className="flex items-center gap-3 mb-4 px-1">
                <div className="h-px flex-1 bg-border" />
                <h2 className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground text-center">
                  {section.title}
                </h2>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(!section.links || section.links.length === 0) ? (
                  <div className="col-span-2 p-6 bg-card border border-border rounded-[18px] text-center">
                    <p className="text-sm text-muted-foreground font-medium italic">Coming Soon</p>
                  </div>
                ) : (
                  section.links.map((link) => {
                    const IconComponent = IconMap[link.iconName] || LinkIcon;
                    const spanClass = link.size === "long" ? "col-span-2" : "col-span-1";

                    return (
                      <a
                        key={link.id}
                        href={link.url}
                        target={link.url.startsWith("http") ? "_blank" : undefined}
                        rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}
                        className={`${spanClass} group bg-card border border-border rounded-[18px] p-4 flex flex-col justify-between active:scale-[0.98] transition-all hover:border-foreground/30 min-h-[110px] shadow-xs`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="p-2 rounded-[8px] bg-secondary border border-border text-foreground group-hover:scale-105 transition-transform duration-200">
                            <IconComponent className="h-5 w-5" />
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                        </div>
                        <div>
                          <h3 className="font-display font-bold text-foreground text-[14px] leading-tight">{link.title}</h3>
                          {link.description && (
                            <p className="text-muted-foreground text-[10px] font-medium mt-1 line-clamp-1">{link.description}</p>
                          )}
                        </div>
                      </a>
                    );
                  })
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* PWA Download App Button */}
        <div className="mt-4">
           <InstallPWAButton />
        </div>
        </div>
      </main>
      {/* Modals outside conditional render tree */}
      <Drawer open={isOuterDrawerOpen} onOpenChange={setIsOuterDrawerOpen}>
        <DrawerContent className="bg-card border-t border-border text-foreground p-6 sm:p-7 max-w-[420px] mx-auto w-full outline-none rounded-t-[24px] shadow-2xl">
          <DrawerTitle className="font-display text-xl font-bold mb-1.5 text-center text-foreground">Login Options</DrawerTitle>
          <p className="text-xs text-muted-foreground text-center mb-6">Select your role to access management tools</p>
          <div className="flex flex-col gap-3.5">
            <Link href="/faculty/login" onClick={() => setIsOuterDrawerOpen(false)} className="bg-secondary hover:border-muted border border-border p-4 rounded-[16px] flex items-center gap-4 transition-colors group">
              <div className="h-10 w-10 rounded-[12px] bg-card border border-border flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5 text-foreground" />
              </div>
              <div className="text-left">
                <span className="block text-sm font-bold text-foreground">Login as Faculty</span>
                <span className="block text-xs text-muted-foreground mt-0.5">Manage schedules and counselling hours</span>
              </div>
            </Link>
            
            <Link 
              href="/crs"
              onClick={() => setIsOuterDrawerOpen(false)}
              className="bg-secondary hover:border-muted border border-border p-4 rounded-[16px] flex items-center gap-4 transition-colors text-left w-full group"
            >
              <div className="h-10 w-10 rounded-[12px] bg-card border border-border flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-foreground" />
              </div>
              <div className="text-left">
                <span className="block text-sm font-bold text-foreground">Login as CR</span>
                <span className="block text-xs text-muted-foreground mt-0.5">Post class announcements and notices</span>
              </div>
            </Link>
          </div>
          <DrawerClose className="btn mt-5 w-full cursor-pointer">
            Cancel
          </DrawerClose>
        </DrawerContent>
      </Drawer>

    </div>
  );
}
