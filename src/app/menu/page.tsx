"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, onValue } from "firebase/database";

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
import { CRAccessModal } from "@/components/academic/CRAccessModal";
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
  const [isCRModalOpen, setIsCRModalOpen] = useState(false);

  useEffect(() => {
    let unsubscribeDb: () => void;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        const requestsRef = ref(db, 'crRequests');
        unsubscribeDb = onValue(requestsRef, (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const reqs = Object.values(data) as any[];
            const myReq = reqs.find((r) => r.userEmail === user.email);
            if (myReq) {
              setCrStatus(myReq.status);
            } else {
              setCrStatus("none");
            }
          }
        });
      } else {
        setCrStatus("none");
      }
    });
    return () => {
      unsubscribeAuth();
      if (unsubscribeDb) unsubscribeDb();
    };
  }, []);

  const renderLoginButton = () => {
    if (facultyTeacherId) {
      return (
        <Link href="/faculty/dashboard" className="flex-1 group relative overflow-hidden rounded-[20px] bg-card border border-border/40 p-4 shadow-sm active:scale-95 transition-all duration-300 flex items-center gap-3 w-full text-left">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <LayoutDashboard className="w-5 h-5 text-primary" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <h3 className="font-bold text-foreground text-sm leading-tight group-hover:text-primary transition-colors">
              Dashboard
            </h3>
            <p className="text-[10px] text-muted-foreground font-medium truncate">Faculty</p>
          </div>
          <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-bl-full translate-x-8 -translate-y-8 group-hover:scale-150 transition-transform duration-500 ease-out" />
        </Link>
      );
    }
    
    if (crStatus === "approved") {
      return (
        <Link href="/profile" className="flex-1 group relative overflow-hidden rounded-[20px] bg-card border border-border/40 p-4 shadow-sm active:scale-95 transition-all duration-300 flex items-center gap-3 w-full text-left">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-primary" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <h3 className="font-bold text-foreground text-sm leading-tight group-hover:text-primary transition-colors">
              Profile
            </h3>
            <p className="text-[10px] text-muted-foreground font-medium truncate">Class Representative</p>
          </div>
          <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-bl-full translate-x-8 -translate-y-8 group-hover:scale-150 transition-transform duration-500 ease-out" />
        </Link>
      );
    }

    if (crStatus === "pending") {
      return (
        <button onClick={() => setIsCRModalOpen(true)} className="flex-1 group relative overflow-hidden rounded-[20px] bg-card border border-border/40 p-4 shadow-sm active:scale-95 transition-all duration-300 flex items-center gap-3 w-full text-left">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <h3 className="font-bold text-foreground text-sm leading-tight group-hover:text-amber-500 transition-colors">
              Status
            </h3>
            <p className="text-[10px] text-muted-foreground font-medium truncate">Pending Approval</p>
          </div>
          <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/5 rounded-bl-full translate-x-8 -translate-y-8 group-hover:scale-150 transition-transform duration-500 ease-out" />
        </button>
      );
    }

    return (
      <button onClick={() => setIsOuterDrawerOpen(true)} className="flex-1 group relative overflow-hidden rounded-[20px] bg-card border border-border/40 p-4 shadow-sm active:scale-95 transition-all duration-300 flex items-center gap-3 w-full text-left">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <UserCheck className="w-5 h-5 text-primary" />
        </div>
        <div className="text-left flex-1 min-w-0">
          <h3 className="font-bold text-foreground text-sm leading-tight group-hover:text-primary transition-colors">
            Login
          </h3>
          <p className="text-[10px] text-muted-foreground font-medium truncate">Faculty or CR</p>
        </div>
        <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-bl-full translate-x-8 -translate-y-8 group-hover:scale-150 transition-transform duration-500 ease-out" />
      </button>
    );
  };

  return (
    <div className="flex flex-col min-h-screen pb-32 bg-background relative overflow-hidden">
      {/* Background Ambient Glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full h-[50vh] bg-primary/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Header */}
      <div className="px-6 pt-2 pb-6 flex items-center justify-between z-10 sticky top-0 bg-background/60 backdrop-blur-2xl border-b border-border/5">
        <div className="max-w-4xl mx-auto w-full flex items-center justify-between">
          <div>
            <h1 className="text-[32px] font-black tracking-tight leading-none text-foreground flex items-center gap-2">
              Explore <Compass className="w-6 h-6 text-primary" />
            </h1>
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mt-1">Discover Everything</p>
          </div>
        </div>
      </div>

      <div className="px-5 flex flex-col gap-4 mt-6 z-10 max-w-4xl mx-auto w-full">
        
        {/* Premium Bento Grid - Top Section */}
        <div className="grid grid-cols-2 gap-3">
          
          {/* Notes (Spans 1 col, 1 row) */}
          <Link
            href="/notes"
            className="group relative overflow-hidden rounded-[24px] bg-card border border-border/40 p-5 shadow-sm active:scale-95 transition-all duration-300"
          >
            <div className="absolute -right-10 -top-10 w-32 h-32 bg-purple-500/20 blur-2xl group-hover:bg-purple-500/30 transition-all duration-500" />
            <div className="w-12 h-12 rounded-[16px] bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
              <FileText className="text-purple-500 h-6 w-6" />
            </div>
            <h3 className="font-black text-foreground text-lg leading-none">Notes</h3>
            <p className="text-[11px] font-medium text-muted-foreground mt-1">Your thoughts</p>
          </Link>

          {/* Faculty Options (Spans 1 col, 1 row) */}
          <div className="flex flex-col gap-3 h-full">
            {/* Dynamic Login / Profile / Dashboard Button */}
            {renderLoginButton()}

            {/* Directories */}
            <div className="flex gap-3 flex-1">
              <Link
                href="/cr-info"
                className="flex-1 group relative overflow-hidden rounded-[20px] bg-card border border-border/40 p-3 shadow-sm active:scale-95 transition-all duration-300 flex flex-col justify-center items-center gap-2"
              >
                <div className="absolute -right-6 -top-6 w-16 h-16 bg-emerald-500/20 blur-xl group-hover:bg-emerald-500/30 transition-all duration-500" />
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex shrink-0 items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Users className="text-emerald-500 h-4 w-4" />
                </div>
                <div className="text-center min-w-0">
                  <h3 className="font-black text-foreground text-[12px] leading-tight truncate">CR Info</h3>
                  <p className="text-[9px] font-medium text-muted-foreground mt-0.5 truncate">Directory</p>
                </div>
              </Link>

              <Link
                href="/faculty"
                className="flex-1 group relative overflow-hidden rounded-[20px] bg-card border border-border/40 p-3 shadow-sm active:scale-95 transition-all duration-300 flex flex-col justify-center items-center gap-2"
              >
                <div className="absolute -right-6 -top-6 w-16 h-16 bg-blue-500/20 blur-xl group-hover:bg-blue-500/30 transition-all duration-500" />
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex shrink-0 items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Contact className="text-blue-500 h-4 w-4" />
                </div>
                <div className="text-center min-w-0">
                  <h3 className="font-black text-foreground text-[12px] leading-tight truncate">Faculty</h3>
                  <p className="text-[9px] font-medium text-muted-foreground mt-0.5 truncate">Directory</p>
                </div>
              </Link>
            </div>
          </div>

          {/* DIU Sync Community (Telegram Forum) */}
          <Link
            href="/community"
            className="col-span-2 group relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2ea6ff]/15 via-[#2b5278]/10 to-transparent border border-[#2ea6ff]/30 p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-300 shadow-sm hover:border-[#2ea6ff]/50"
          >
            <div className="absolute right-0 top-0 w-1/2 h-full bg-gradient-to-l from-[#2ea6ff]/10 to-transparent blur-xl" />
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-12 h-12 rounded-[16px] bg-[#2ea6ff]/20 border border-[#2ea6ff]/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 p-2 shadow-[0_0_15px_rgba(46,166,255,0.25)] overflow-hidden">
                <NextImage
                  src={config?.branding?.logoUrl || "/logo.png"}
                  alt="DIU Sync Logo"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-foreground text-lg">DIU Sync Community</h3>
                  <span className="text-[10px] bg-[#2ea6ff]/20 text-[#2ea6ff] font-bold px-2 py-0.5 rounded-full border border-[#2ea6ff]/30">
                    Live Chat
                  </span>
                </div>
                <p className="text-[12px] font-medium text-muted-foreground">Ask questions & discuss with verified students</p>
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-background/50 flex items-center justify-center backdrop-blur-sm relative z-10">
              <ChevronRight className="text-[#2ea6ff] h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Row 1: Attendance Tracker (1 col) */}
          <Link
            href="/attendance"
            className="col-span-1 group relative overflow-hidden rounded-[24px] bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 p-4 sm:p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-300"
          >
            <div className="absolute right-0 top-0 w-1/2 h-full bg-gradient-to-l from-primary/10 to-transparent blur-xl" />
            <div className="flex items-center gap-3 sm:gap-4 relative z-10 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] sm:rounded-[16px] bg-primary/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-[0_0_15px_rgba(var(--primary),0.3)]">
                <CheckCircle2 className="text-primary h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-foreground text-sm sm:text-base leading-tight truncate">Attendance</h3>
                <p className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mt-0.5 truncate">Track performance</p>
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-background/50 flex items-center justify-center backdrop-blur-sm relative z-10 shrink-0 ml-1">
              <ChevronRight className="text-primary h-3.5 w-3.5 sm:h-4 sm:w-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Row 1: Registered Courses (1 col) */}
          <Link
            href="/registered-courses"
            className="col-span-1 group relative overflow-hidden rounded-[24px] bg-card border border-border/40 p-4 sm:p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-300"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] sm:rounded-[16px] bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                <ListTodo className="text-blue-500 h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-foreground text-sm sm:text-base leading-tight truncate">My Courses</h3>
                <p className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mt-0.5 truncate">Manage schedule</p>
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-secondary flex items-center justify-center group-hover:bg-blue-500/10 transition-colors shrink-0 ml-1">
              <ChevronRight className="text-muted-foreground group-hover:text-blue-500 h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors" />
            </div>
          </Link>
          
          {/* Row 2: Transport Schedule (1 col) */}
          <Link
            href="/transport"
            className="col-span-1 group relative overflow-hidden rounded-[24px] bg-card border border-border/40 p-4 sm:p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-300"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] sm:rounded-[16px] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                <Map className="text-emerald-500 h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-foreground text-sm sm:text-base leading-tight truncate">Transport</h3>
                <p className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mt-0.5 truncate">Bus schedule</p>
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-secondary flex items-center justify-center group-hover:bg-emerald-500/10 transition-colors shrink-0 ml-1">
              <ChevronRight className="text-muted-foreground group-hover:text-emerald-500 h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors" />
            </div>
          </Link>

          {/* Row 2: Support & Feedback (1 col) */}
          <Link
            href="/feedback"
            className="col-span-1 group relative overflow-hidden rounded-[24px] bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/25 p-4 sm:p-5 flex items-center justify-between active:scale-[0.98] transition-all duration-300"
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] sm:rounded-[16px] bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                <Heart className="text-amber-500 h-5 w-5 sm:h-6 sm:w-6 fill-amber-500/20" />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-foreground text-sm sm:text-base leading-tight truncate">Feedback</h3>
                <p className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mt-0.5 truncate">Help desk</p>
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-secondary flex items-center justify-center group-hover:bg-amber-500/10 transition-colors shrink-0 ml-1">
              <ChevronRight className="text-muted-foreground group-hover:text-amber-500 h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors" />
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
                <div className="h-px flex-1 bg-border/40" />
                <h2 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center">
                  {section.title}
                </h2>
                <div className="h-px flex-1 bg-border/40" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(!section.links || section.links.length === 0) ? (
                  <div className="col-span-2 p-6 bg-card border border-border/40 rounded-[24px] text-center">
                    <p className="text-sm text-muted-foreground font-medium italic">Coming Soon</p>
                  </div>
                ) : (
                  section.links.map((link, idx) => {
                    const IconComponent = IconMap[link.iconName] || LinkIcon;
                    const spanClass = link.size === "long" ? "col-span-2" : "col-span-1";

                    return (
                      <a
                        key={link.id}
                        href={link.url}
                        target={link.url.startsWith("http") ? "_blank" : undefined}
                        rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}
                        className={`${spanClass} group bg-card border border-border/40 rounded-[24px] p-4 flex flex-col justify-between active:scale-[0.98] transition-all hover:border-primary/30 min-h-[110px]`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className={`p-2 rounded-xl ${link.colorCode} group-hover:scale-110 transition-transform duration-300`}>
                            <IconComponent className="h-5 w-5" />
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground/30 group-hover:text-muted-foreground transition-colors" />
                        </div>
                        <div>
                          <h3 className="font-bold text-foreground text-[14px] leading-tight">{link.title}</h3>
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
      {/* Modals outside conditional render tree */}
      <Drawer open={isOuterDrawerOpen} onOpenChange={setIsOuterDrawerOpen}>
        <DrawerContent className="bg-[#1a1c23] border-none text-slate-100 p-6 max-w-sm mx-auto w-full outline-none">
          <DrawerTitle className="text-xl font-bold mb-4 text-center">Login Options</DrawerTitle>
          <div className="flex flex-col gap-3">
            <Link href="/faculty/login" onClick={() => setIsOuterDrawerOpen(false)} className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-xl flex items-center gap-3 transition-colors">
              <UserCheck className="w-5 h-5" />
              <span className="font-semibold">Login as Faculty</span>
            </Link>
            
            <button 
              onClick={() => {
                setIsOuterDrawerOpen(false);
                setTimeout(() => setIsCRModalOpen(true), 150);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-xl flex items-center gap-3 transition-colors text-left w-full"
            >
              <ShieldCheck className="w-5 h-5" />
              <span className="font-semibold">Login as CR</span>
            </button>
          </div>
          <DrawerClose className="mt-4 p-3 w-full border border-slate-700 rounded-xl text-slate-300 font-medium hover:bg-slate-800 transition-colors">
            Cancel
          </DrawerClose>
        </DrawerContent>
      </Drawer>

      <CRAccessModal open={isCRModalOpen} onOpenChange={setIsCRModalOpen} />

    </div>
  );
}
