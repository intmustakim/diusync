"use client";

import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, Search, GraduationCap, Calendar, Users, Phone, Mail, IdCard, CheckCircle2 } from "lucide-react";
import { FaTelegramPlane, FaWhatsapp, FaFacebook } from "react-icons/fa";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import { useActiveVersionId, useDepartments, useDirectory } from "@/lib/db";
import { DEFAULT_DEPARTMENT } from "@/lib/departments";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { motion, AnimatePresence } from "framer-motion";
import { SiteFooter } from "@/components/SiteFooter";

export default function CRInfoPage() {
  const [crs, setCrs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("All");
  const [selectedSection, setSelectedSection] = useState("All");
  const [selectedCR, setSelectedCR] = useState<any>(null);

  const { departments } = useDepartments();
  const [selectedDeptId, setSelectedDeptId] = useState(DEFAULT_DEPARTMENT.id);
  const { versionId } = useActiveVersionId(selectedDeptId);
  const { directory } = useDirectory(versionId);

  useEffect(() => {
    const requestsRef = ref(db, 'crRequests');
    const unsubscribe = onValue(requestsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const crList = Object.keys(data).map(key => ({
          id: key,
          ...data[key],
          name: data[key].userName || data[key].name,
          email: data[key].userEmail || data[key].email,
          photo: data[key].photoURL || data[key].userPhoto || data[key].photo, // Fallback chain for image
        })).filter(cr => {
          if (cr.status !== "approved") return false;
          const dept = cr.department?.toLowerCase();
          const targetDept = selectedDeptId.toLowerCase();
          const targetName = departments.find(d => d.id === selectedDeptId)?.name.toLowerCase();
          return dept === targetDept || dept === targetName;
        });
        setCrs(crList);
      } else {
        setCrs([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [selectedDeptId, departments]);

  const batches = useMemo(() => {
    return Object.keys(directory).sort((a, b) => parseInt(a) - parseInt(b));
  }, [directory]);

  const sections = useMemo(() => {
    if (selectedBatch === "All") {
      const s = new Set<string>();
      Object.values(directory).forEach(secList => secList.forEach(sec => s.add(sec)));
      return Array.from(s).sort();
    }
    return [...(directory[selectedBatch] || [])].sort();
  }, [directory, selectedBatch]);

  const filteredCrs = useMemo(() => {
    return crs.filter(cr => {
      const matchesSearch = cr.name?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
      const matchesBatch = selectedBatch === "All" || cr.batch === selectedBatch;
      const matchesSection = selectedSection === "All" || cr.section === selectedSection;
      return matchesSearch && matchesBatch && matchesSection;
    });
  }, [crs, searchQuery, selectedBatch, selectedSection]);

  const groupedCrs = useMemo(() => {
    const groups: { [key: string]: any[] } = {};
    filteredCrs.forEach(cr => {
      const batch = cr.batch || "Unknown Batch";
      if (!groups[batch]) groups[batch] = [];
      groups[batch].push(cr);
    });
    return groups;
  }, [filteredCrs]);

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 selection:bg-primary/30">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute bottom-[20%] left-[-10%] w-[50%] h-[30%] rounded-full bg-blue-500/5 blur-[120px]" />
      </div>

      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-2xl border-b border-border/40 px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/menu" className="w-10 h-10 flex items-center justify-center rounded-full bg-secondary/50 hover:bg-secondary transition-all active:scale-95">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </Link>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/80">Class Representatives</h1>
        </div>
        
        <div className="relative w-full sm:max-w-xs sm:ml-auto">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-muted-foreground" />
          </div>
          <input
            type="text"
            placeholder="Search CR name..."
            className="w-full bg-secondary/40 border border-border/50 text-foreground text-sm rounded-full pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-secondary/60 transition-all shadow-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6 relative z-10">
        {/* Filters */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 items-center bg-card/60 backdrop-blur-xl p-3 sm:p-4 rounded-3xl border border-border/50 shadow-sm"
        >
          <FilterSelect 
            label="Department"
            className="col-span-2 sm:col-span-1"
            value={selectedDeptId}
            onValueChange={(val: string) => {
              setSelectedDeptId(val);
              setSelectedBatch("All");
              setSelectedSection("All");
            }}
            options={departments.map(d => ({ value: d.id, label: `${d.shortName || d.id} - ${d.name}` }))}
            displayValue={(departments.find(d => d.id === selectedDeptId)?.name || selectedDeptId).toUpperCase()}
          />
          <FilterSelect 
            label="Batch"
            value={selectedBatch}
            onValueChange={(val: string) => {
              setSelectedBatch(val);
              setSelectedSection("All");
            }}
            options={[{value: "All", label: "All"}, ...batches.map(b => ({ value: b, label: b }))]}
            displayValue={selectedBatch}
          />
          <FilterSelect 
            label="Section"
            value={selectedSection}
            onValueChange={setSelectedSection}
            options={[{value: "All", label: "All"}, ...sections.map(s => ({ value: s, label: s }))]}
            displayValue={selectedSection}
            disabled={selectedBatch === "All"}
          />
        </motion.div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          </div>
        ) : filteredCrs.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} 
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="w-20 h-20 bg-secondary/50 rounded-full flex items-center justify-center mb-4 border border-border/50">
              <Users className="w-10 h-10 text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">No CRs Found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              Try adjusting your search or filters to find the representative you're looking for.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-10 mt-6">
            {Object.keys(groupedCrs).sort((a, b) => parseInt(a) - parseInt(b)).map((batch, batchIdx) => (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: batchIdx * 0.1 }}
                key={batch}
              >
                <div className="flex items-center gap-3 mb-4 pl-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                    <GraduationCap className="w-4 h-4 text-primary" />
                  </div>
                  <h2 className="text-foreground font-bold text-lg">Batch {batch}</h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-border/80 to-transparent ml-2" />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {groupedCrs[batch].map((cr, idx) => (
                    <CRCard 
                      key={cr.id} 
                      cr={cr} 
                      onClick={() => setSelectedCR(cr)} 
                      idx={idx} 
                    />
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <CRDetailsDrawer 
        cr={selectedCR} 
        onClose={() => setSelectedCR(null)} 
      />

      <SiteFooter />
    </div>
  );
}

function FilterSelect({ label, value, onValueChange, options, displayValue, disabled, className = "" }: any) {
  return (
    <div className={`bg-secondary/40 rounded-[20px] border border-border/40 flex flex-col items-center justify-center p-2 sm:p-2.5 transition-colors hover:bg-secondary/60 ${className}`}>
      <span className="text-muted-foreground text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-0.5">{label}</span>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger className="h-7 sm:h-8 w-full bg-transparent border-none shadow-none text-foreground text-xs sm:text-sm font-bold focus:ring-0 px-2 flex justify-center">
          <span className="truncate block text-center max-w-[220px] sm:max-w-[130px]">
            {displayValue}
          </span>
        </SelectTrigger>
        <SelectContent className="bg-background/95 backdrop-blur-xl border-border/50 max-h-72">
          {options.map((opt: any) => (
            <SelectItem key={opt.value} value={opt.value} className="cursor-pointer focus:bg-primary/10 rounded-lg my-1">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function CRCard({ cr, onClick, idx }: any) {
  const [imgError, setImgError] = useState(false);
  const colors = [
    "from-red-500/20 to-rose-500/20 text-red-500 border-red-500/20",
    "from-blue-500/20 to-cyan-500/20 text-blue-500 border-blue-500/20",
    "from-emerald-500/20 to-teal-500/20 text-emerald-500 border-emerald-500/20",
    "from-amber-500/20 to-orange-500/20 text-amber-500 border-amber-500/20",
    "from-purple-500/20 to-fuchsia-500/20 text-purple-500 border-purple-500/20",
    "from-indigo-500/20 to-violet-500/20 text-indigo-500 border-indigo-500/20",
  ];
  
  const colorClass = colors[idx % colors.length];
  const displayName = cr.name || "Unknown CR";
  const avatarUrl = cr.photo && !imgError 
    ? cr.photo 
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=random&color=fff&size=150&font-bold=true`;

  return (
    <motion.div 
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="bg-card/40 backdrop-blur-md border border-border/60 hover:border-primary/40 rounded-[24px] p-3 sm:p-4 flex items-center gap-4 cursor-pointer transition-all shadow-sm group overflow-hidden relative"
      onClick={onClick}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/5 to-primary/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out" />
      
      <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center font-bold text-lg shrink-0 bg-gradient-to-tr ${colorClass} shadow-inner overflow-hidden relative z-10`}>
        <img 
          src={avatarUrl} 
          alt={displayName} 
          onError={() => setImgError(true)}
          className="w-full h-full object-cover" 
        />
      </div>
      
      <div className="flex-1 min-w-0 relative z-10">
        <div className="flex items-center gap-1.5 mb-0.5">
          <h3 className="font-bold text-foreground text-sm sm:text-base truncate">{displayName}</h3>
          <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[10px] sm:text-xs font-semibold bg-secondary text-secondary-foreground px-2 py-0.5 rounded-md border border-border/50">
            {cr.batch ? `${cr.batch}-${cr.section || 'Unknown'}` : 'N/A'}
          </span>
          {cr.shift && (
            <span className="text-[10px] sm:text-xs text-muted-foreground font-medium">
              {cr.shift}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function CRDetailsDrawer({ cr, onClose }: { cr: any, onClose: () => void }) {
  const [imgError, setImgError] = useState(false);

  // Reset img error when CR changes
  useEffect(() => {
    setImgError(false);
  }, [cr]);

  if (!cr) return null;

  const displayName = cr.name || "Unknown CR";
  const avatarUrl = cr.photo && !imgError 
    ? cr.photo 
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=0ea5e9&color=fff&size=256&font-bold=true`;

  return (
    <Drawer open={!!cr} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="bg-background/90 backdrop-blur-3xl border-border/50 text-foreground flex flex-col h-auto max-h-[90vh] outline-none max-w-lg mx-auto w-full rounded-t-[32px] pb-8 pt-0 px-0 overflow-visible">
        <div className="w-full h-full relative">
          
          <div className="absolute -top-14 left-1/2 -translate-x-1/2 z-50">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
              <img 
                src={avatarUrl} 
                alt={displayName} 
                onError={() => setImgError(true)}
                className="w-28 h-28 rounded-full object-cover border-4 border-background bg-secondary relative z-10 shadow-xl" 
              />
              <div className="absolute bottom-1 right-1 bg-blue-500 rounded-full p-1 border-2 border-background z-20">
                <CheckCircle2 className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>
          
          <div className="pt-20 px-4 sm:px-6 flex flex-col items-center overflow-y-auto hide-scrollbar w-full max-h-[calc(90vh-3rem)] pb-10">
            
            <h2 className="text-2xl font-bold mt-2 text-center text-foreground tracking-tight">{displayName}</h2>
            <div className="flex items-center gap-2 mt-2 bg-primary/10 px-4 py-1.5 rounded-full border border-primary/20">
              <GraduationCap className="w-4 h-4 text-primary" />
              <p className="text-primary text-xs font-bold uppercase tracking-wider">CR of {cr.batch}-{cr.section}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full mt-8 mb-6">
              <a href={`tel:${cr.personalPhone || cr.phone}`} className="flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 py-3 rounded-2xl font-bold transition-colors active:scale-95 shadow-sm">
                <Phone className="w-5 h-5" />
                <span>Call CR</span>
              </a>
              <a href={`mailto:${cr.email}`} className="flex items-center justify-center gap-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-600 dark:text-blue-400 py-3 rounded-2xl font-bold transition-colors active:scale-95 shadow-sm">
                <Mail className="w-5 h-5" />
                <span>Email CR</span>
              </a>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4">
              {cr.studentId && (
                <InfoCard icon={<IdCard className="w-5 h-5 text-foreground/70" />} label="Student ID" value={cr.studentId} />
              )}
              {cr.personalPhone && (
                <InfoCard icon={<Phone className="w-5 h-5 text-foreground/70" />} label="Phone" value={cr.personalPhone} />
              )}
              {cr.email && (
                <div className="sm:col-span-2">
                  <InfoCard icon={<Mail className="w-5 h-5 text-foreground/70" />} label="Email" value={cr.email} />
                </div>
              )}
              
              {cr.personalWhatsapp && (
                <SocialCard 
                  href={`https://wa.me/${cr.personalWhatsapp}`} 
                  icon={<FaWhatsapp className="w-5 h-5 text-emerald-500" />} 
                  label="WhatsApp" 
                  value={cr.personalWhatsapp} 
                  colorClass="hover:border-emerald-500/50 hover:bg-emerald-500/5 bg-emerald-500/10"
                />
              )}
              
              {cr.telegramNumber && (
                <SocialCard 
                  href={`https://t.me/${cr.telegramNumber}`} 
                  icon={<FaTelegramPlane className="w-5 h-5 text-[#0088cc]" />} 
                  label="Telegram" 
                  value={cr.telegramNumber} 
                  colorClass="hover:border-[#0088cc]/50 hover:bg-[#0088cc]/5 bg-[#0088cc]/10"
                />
              )}
              
              {cr.facebookId && (
                <div className="sm:col-span-2">
                  <SocialCard 
                    href={cr.facebookId.includes('http') ? cr.facebookId : `https://${cr.facebookId}`} 
                    icon={<FaFacebook className="w-5 h-5 text-blue-500" />} 
                    label="Social Media" 
                    value="View Facebook Profile" 
                    colorClass="hover:border-blue-500/50 hover:bg-blue-500/5 bg-blue-500/10"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function InfoCard({ icon, label, value }: any) {
  return (
    <div className="bg-secondary/40 border border-border/50 rounded-2xl p-4 flex items-center gap-4 hover:bg-secondary/60 transition-colors">
      <div className="bg-background shadow-sm p-2.5 rounded-xl border border-border/50 shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-foreground font-bold text-sm truncate">{value}</p>
        <p className="text-muted-foreground text-[11px] uppercase tracking-wider font-semibold mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function SocialCard({ href, icon, label, value, colorClass }: any) {
  const content = (
    <>
      <div className={`p-2.5 rounded-xl border border-border/50 shrink-0 ${colorClass.split(' ').pop()}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-foreground font-bold text-sm truncate">{value}</p>
        <p className="text-muted-foreground text-[11px] uppercase tracking-wider font-semibold mt-0.5">{label}</p>
      </div>
    </>
  );

  const baseClasses = `bg-secondary/40 border border-border/50 rounded-2xl p-4 flex items-center gap-4 transition-all active:scale-[0.98] ${colorClass}`;

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={baseClasses}>
        {content}
      </a>
    );
  }

  return <div className={baseClasses}>{content}</div>;
}
