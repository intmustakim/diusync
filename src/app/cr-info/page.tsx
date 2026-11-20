"use client";

import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, Search, GraduationCap, Calendar, Users, Phone, Mail, IdCard, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { FaTelegramPlane, FaWhatsapp, FaFacebook } from "react-icons/fa";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import { useActiveVersionId, useDepartments, useDirectory, fetchDbRest } from "@/lib/db";
import { DEFAULT_DEPARTMENT } from "@/lib/departments";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { motion, AnimatePresence } from "framer-motion";
import { SiteFooter } from "@/components/SiteFooter";

export default function CRInfoPage() {
  const [rawRequests, setRawRequests] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("All");
  const [selectedSection, setSelectedSection] = useState("All");
  const [selectedCR, setSelectedCR] = useState<any>(null);

  const { departments } = useDepartments();
  const [selectedDeptId, setSelectedDeptId] = useState(DEFAULT_DEPARTMENT.id);
  const { versionId } = useActiveVersionId(selectedDeptId);
  const { directory } = useDirectory(versionId);

  useEffect(() => {
    let isActive = true;
    let settledViaSdk = false;
    setLoading(true);
    setFetchError(null);

    const tryRestFallback = async (reportError: boolean) => {
      try {
        const restVal = await fetchDbRest<Record<string, any>>("crRequests", 5000);
        if (!isActive || settledViaSdk) return;
        setRawRequests(restVal || {});
        setFetchError(null);
        setLoading(false);
      } catch (err) {
        if (!isActive || settledViaSdk) return;
        if (reportError) {
          console.error("Failed to load CR requests:", err);
          setFetchError("Unable to load CR directory right now. Please try again.");
        }
        setLoading(false);
      }
    };

    const fallbackTimer = setTimeout(() => {
      if (!settledViaSdk) {
        void tryRestFallback(true);
      }
    }, 2800);

    const requestsRef = ref(db, "crRequests");
    const unsubscribe = onValue(
      requestsRef,
      (snapshot) => {
        if (!isActive) return;
        settledViaSdk = true;
        clearTimeout(fallbackTimer);
        setRawRequests(snapshot.exists() ? snapshot.val() : {});
        setFetchError(null);
        setLoading(false);
      },
      (err) => {
        if (!isActive) return;
        clearTimeout(fallbackTimer);
        console.warn("crRequests listener error, trying REST fallback:", err);
        void tryRestFallback(true);
      }
    );

    return () => {
      isActive = false;
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, [reloadTick]);

  const crs = useMemo(() => {
    if (!rawRequests) return [];
    const targetDept = selectedDeptId.toLowerCase();
    const deptObj = departments.find((d) => d.id === selectedDeptId);
    const targetName = deptObj?.name?.toLowerCase();
    const targetShort = deptObj?.shortName?.toLowerCase();

    return Object.keys(rawRequests)
      .map((key) => ({
        id: key,
        ...rawRequests[key],
        name: rawRequests[key].userName || rawRequests[key].name,
        email: rawRequests[key].userEmail || rawRequests[key].email,
        photo: rawRequests[key].photoURL || rawRequests[key].userPhoto || rawRequests[key].photo,
      }))
      .filter((cr) => {
        if (cr.status !== "approved") return false;
        const dept = cr.department?.trim().toLowerCase();
        return (
          dept === targetDept ||
          (!!targetName && dept === targetName) ||
          (!!targetShort && dept === targetShort)
        );
      });
  }, [rawRequests, selectedDeptId, departments]);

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
    <div className="min-h-screen w-full flex flex-col items-center bg-[var(--bg)] text-[var(--fg)]">
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-12">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-10 flex flex-col items-center justify-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--card)] border border-[var(--border)] text-[var(--muted)] mb-3 shadow-xs">
            <Users className="h-3.5 w-3.5 text-[var(--fg)]" />
            Class leadership
          </span>
          <h1 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--fg)]">
            Class Representatives
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)] max-w-xl mx-auto leading-relaxed">
            Direct contact directory for academic CRs across departments, batches, and sections.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full max-w-md mx-auto mb-6">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-[var(--muted)]" />
          </div>
          <input
            type="text"
            placeholder="Search CR name..."
            className="w-full bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] placeholder:text-[var(--muted)] text-sm rounded-[12px] pl-10 pr-4 h-11 focus:outline-none focus:border-[var(--fg)] transition-all font-medium"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[var(--card)] p-4 rounded-[18px] border border-[var(--border)] mb-8 shadow-xs">
          <FilterSelect 
            label="Department"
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
            options={[{value: "All", label: "All Batches"}, ...batches.map(b => ({ value: b, label: `Batch ${b}` }))]}
            displayValue={selectedBatch === "All" ? "All Batches" : `Batch ${selectedBatch}`}
          />
          <FilterSelect 
            label="Section"
            value={selectedSection}
            onValueChange={setSelectedSection}
            options={[{value: "All", label: "All Sections"}, ...sections.map(s => ({ value: s, label: `Section ${s}` }))]}
            displayValue={selectedSection === "All" ? "All Sections" : `Section ${selectedSection}`}
            disabled={selectedBatch === "All"}
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 border-2 border-[var(--border)] border-t-[var(--fg)] rounded-full animate-spin"></div>
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--card)] p-10">
            <div className="w-12 h-12 bg-[var(--fld)] rounded-full flex items-center justify-center mb-3 border border-[var(--border)]">
              <AlertCircle className="w-6 h-6 text-[var(--muted)]" />
            </div>
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-[var(--fg)]">Unable to Load CR Directory</h3>
            <p className="text-xs text-[var(--muted)] mt-1 max-w-xs">{fetchError}</p>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[var(--fg)] text-[var(--bg)] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </button>
          </div>
        ) : filteredCrs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--card)] p-10">
            <div className="w-12 h-12 bg-[var(--fld)] rounded-full flex items-center justify-center mb-3 border border-[var(--border)]">
              <Users className="w-6 h-6 text-[var(--muted)]" />
            </div>
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-[var(--fg)]">No CRs Found</h3>
            <p className="text-xs text-[var(--muted)] mt-1 max-w-xs">
              Try adjusting your search or filters to find the representative you&apos;re looking for.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.keys(groupedCrs).sort((a, b) => parseInt(a) - parseInt(b)).map((batch, batchIdx) => (
              <div key={batch}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-7 h-7 rounded-[8px] bg-[var(--fld)] border border-[var(--fbd)] flex items-center justify-center">
                    <GraduationCap className="w-3.5 h-3.5 text-[var(--fg)]" />
                  </div>
                  <h2 className="text-[var(--fg)] font-bold text-sm font-['Bricolage_Grotesque',sans-serif]">Batch {batch}</h2>
                  <div className="h-px flex-1 bg-[var(--border)] ml-2" />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {groupedCrs[batch].map((cr, idx) => (
                    <CRCard 
                      key={cr.id} 
                      cr={cr} 
                      onClick={() => setSelectedCR(cr)} 
                      idx={idx} 
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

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
    <div className={`bg-[var(--fld)] rounded-[12px] border border-[var(--fbd)] flex flex-col p-2.5 transition-colors ${className}`}>
      <span className="text-[var(--muted)] text-xs font-semibold mb-1 pl-1">{label}</span>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger className="h-8 w-full bg-transparent border-none shadow-none text-[var(--fg)] text-xs sm:text-sm font-semibold focus:ring-0 px-1">
          <span className="truncate block text-left">
            {displayValue}
          </span>
        </SelectTrigger>
        <SelectContent className="bg-[var(--card)] border-[var(--border)] rounded-[14px] max-h-72">
          {options.map((opt: any) => (
            <SelectItem key={opt.value} value={opt.value} className="cursor-pointer rounded-[8px]">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function CRCard({ cr, onClick }: any) {
  const [imgError, setImgError] = useState(false);
  const displayName = cr.name || "Unknown CR";

  return (
    <div 
      className="bg-[var(--card)] border border-[var(--border)] hover:border-[var(--fg)]/50 rounded-[18px] p-3.5 sm:p-4 flex items-center gap-3.5 cursor-pointer transition-all shadow-xs group"
      onClick={onClick}
    >
      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-[var(--border)] bg-[var(--fld)] flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
        {cr.photo && !imgError ? (
          <img 
            src={cr.photo} 
            alt={displayName} 
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover" 
          />
        ) : (
          <span className="text-[var(--fg)] font-bold text-base sm:text-lg select-none">
            {displayName.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <h3 className="font-bold text-[var(--fg)] text-sm sm:text-base truncate">{displayName}</h3>
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok)] shrink-0" title="Verified CR" />
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs font-mono font-semibold bg-[var(--fld)] text-[var(--fg)] px-2 py-0.5 rounded-[6px] border border-[var(--fbd)]">
            {cr.batch ? `${cr.batch}-${cr.section || 'Unknown'}` : 'N/A'}
          </span>
          {cr.shift && (
            <span className="text-xs text-[var(--muted)] font-medium">
              {cr.shift}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function CRDetailsDrawer({ cr, onClose }: { cr: any, onClose: () => void }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [cr]);

  if (!cr) return null;

  const displayName = cr.name || "Unknown CR";

  return (
    <Drawer open={!!cr} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="bg-[var(--card)] border-[var(--border)] text-[var(--fg)] flex flex-col h-auto max-h-[90vh] outline-none max-w-lg mx-auto w-full rounded-t-[20px] pb-8 pt-0 px-0 shadow-2xl">
        <div className="w-full h-full relative">
          
          <div className="pt-6 px-5 sm:px-7 flex flex-col items-center overflow-y-auto hide-scrollbar w-full max-h-[calc(90vh-3rem)] pb-10">
            <div className="w-20 h-20 rounded-full border-2 border-[var(--border)] bg-[var(--fld)] overflow-hidden mb-3 flex items-center justify-center">
              {cr.photo && !imgError ? (
                <img 
                  src={cr.photo} 
                  alt={displayName} 
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover" 
                />
              ) : (
                <span className="text-[var(--fg)] font-bold text-2xl select-none">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            
            <h2 className="text-xl sm:text-2xl font-bold text-center text-[var(--fg)] tracking-tight font-['Bricolage_Grotesque',sans-serif]">{displayName}</h2>
            <div className="flex items-center gap-2 mt-2 bg-[var(--fld)] px-3 py-1 rounded-[8px] border border-[var(--fbd)]">
              <GraduationCap className="w-3.5 h-3.5 text-[var(--fg)]" />
              <p className="text-[var(--fg)] text-xs font-semibold">CR of {cr.batch}-{cr.section}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full mt-6 mb-6">
              <a href={`tel:${cr.personalPhone || cr.phone}`} className="flex items-center justify-center gap-2 bg-[var(--fg)] text-[var(--bg)] py-2.5 rounded-[8px] font-semibold text-xs sm:text-sm hover:opacity-90 transition-opacity">
                <Phone className="w-4 h-4" />
                <span>Call CR</span>
              </a>
              <a href={`mailto:${cr.email}`} className="flex items-center justify-center gap-2 bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] py-2.5 rounded-[8px] font-semibold text-xs sm:text-sm hover:border-[var(--fg)]/40 transition-colors">
                <Mail className="w-4 h-4" />
                <span>Email CR</span>
              </a>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4">
              {cr.studentId && (
                <InfoCard icon={<IdCard className="w-4 h-4 text-[var(--fg)]" />} label="Student ID" value={cr.studentId} />
              )}
              {cr.personalPhone && (
                <InfoCard icon={<Phone className="w-4 h-4 text-[var(--fg)]" />} label="Phone" value={cr.personalPhone} />
              )}
              {cr.email && (
                <div className="sm:col-span-2">
                  <InfoCard icon={<Mail className="w-4 h-4 text-[var(--fg)]" />} label="Email" value={cr.email} />
                </div>
              )}
              
              {cr.personalWhatsapp && (
                <SocialCard 
                  href={`https://wa.me/${cr.personalWhatsapp}`} 
                  icon={<FaWhatsapp className="w-4 h-4 text-[var(--fg)]" />} 
                  label="WhatsApp" 
                  value={cr.personalWhatsapp} 
                />
              )}
              
              {cr.telegramNumber && (
                <SocialCard 
                  href={`https://t.me/${cr.telegramNumber}`} 
                  icon={<FaTelegramPlane className="w-4 h-4 text-[var(--fg)]" />} 
                  label="Telegram" 
                  value={cr.telegramNumber} 
                />
              )}
              
              {cr.facebookId && (
                <div className="sm:col-span-2">
                  <SocialCard 
                    href={cr.facebookId.includes('http') ? cr.facebookId : `https://${cr.facebookId}`} 
                    icon={<FaFacebook className="w-4 h-4 text-[var(--fg)]" />} 
                    label="Social Media" 
                    value="View Facebook Profile" 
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
    <div className="bg-[var(--fld)] border border-[var(--fbd)] rounded-[12px] p-3.5 flex items-center gap-3">
      <div className="bg-[var(--card)] p-2 rounded-[8px] border border-[var(--border)] shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[var(--fg)] font-semibold text-xs sm:text-sm truncate">{value}</p>
        <p className="text-[var(--muted)] text-xs font-medium mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function SocialCard({ href, icon, label, value }: any) {
  const content = (
    <>
      <div className="bg-[var(--card)] p-2 rounded-[8px] border border-[var(--border)] shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[var(--fg)] font-semibold text-xs sm:text-sm truncate">{value}</p>
        <p className="text-[var(--muted)] text-xs font-medium mt-0.5">{label}</p>
      </div>
    </>
  );

  const baseClasses = "bg-[var(--fld)] border border-[var(--fbd)] hover:border-[var(--fg)]/40 rounded-[12px] p-3.5 flex items-center gap-3 transition-colors cursor-pointer";

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={baseClasses}>
        {content}
      </a>
    );
  }

  return <div className={baseClasses}>{content}</div>;
}
