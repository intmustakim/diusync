"use client";

import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, Search, GraduationCap, Calendar, Users, Phone, Mail, IdCard, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { FaTelegramPlane, FaWhatsapp, FaFacebook } from "react-icons/fa";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import { useActiveVersionId, useDepartments, useDirectory } from "@/lib/db";
import { firebaseConfig } from "@/lib/firebase";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { motion, AnimatePresence } from "framer-motion";
import { SiteFooter } from "@/components/SiteFooter";

const AVATAR_COLORS = [
  "#5C6BC0",
  "#EF5350",
  "#AB47BC",
  "#42A5F5",
  "#26A69A",
  "#EC407A",
  "#66BB6A",
  "#FFA726",
  "#78909C",
  "#8D6E63",
  "#29B6F6",
];

function getAvatarColor(seed: string): string {
  if (!seed) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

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
  const [selectedDeptId, setSelectedDeptId] = useState("all");
  const { versionId } = useActiveVersionId(selectedDeptId === "all" ? "" : selectedDeptId);
  const { directory } = useDirectory(versionId);

  useEffect(() => {
    let isActive = true;
    let settledViaSdk = false;
    setLoading(true);
    setFetchError(null);

    const fetchFreshRest = async (reportError: boolean) => {
      try {
        const baseUrl = (
          firebaseConfig.databaseURL || "https://diusyncs-default-rtdb.firebaseio.com"
        ).replace(/\/+$/, "");
        const res = await fetch(`${baseUrl}/crRequests.json?cb=${Date.now()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const restVal = await res.json();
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
        void fetchFreshRest(true);
      }
    }, 1500);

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
        void fetchFreshRest(true);
      }
    );

    return () => {
      isActive = false;
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, [reloadTick]);

  const allApprovedCrs = useMemo(() => {
    if (!rawRequests) return [];
    return Object.keys(rawRequests)
      .map((key) => {
        const item = rawRequests[key] || {};
        return {
          id: key,
          ...item,
          name: item.userName || item.name || "Unknown CR",
          email: item.userEmail || item.email || "",
          phone: item.personalPhone || item.phone || "",
          whatsapp: item.personalWhatsapp || item.whatsapp || "",
          photo: item.photoURL || item.userPhoto || item.photo || "",
        };
      })
      .filter((cr) => String(cr.status || "").trim().toLowerCase() === "approved");
  }, [rawRequests]);

  const crs = useMemo(() => {
    if (selectedDeptId === "all") return allApprovedCrs;
    const targetDept = selectedDeptId.toLowerCase();
    const deptObj = departments.find((d) => d.id === selectedDeptId);
    const targetName = deptObj?.name?.toLowerCase();
    const targetShort = deptObj?.shortName?.toLowerCase();

    return allApprovedCrs.filter((cr) => {
      const dept = (cr.department || "").trim().toLowerCase();
      if (!dept) return false;
      return (
        dept === targetDept ||
        (!!targetName && (dept === targetName || dept.includes(targetName))) ||
        (!!targetShort && (dept === targetShort || dept.includes(`(${targetShort})`)))
      );
    });
  }, [allApprovedCrs, selectedDeptId, departments]);

  const batches = useMemo(() => {
    const batchSet = new Set<string>(Object.keys(directory || {}));
    crs.forEach((cr) => {
      if (cr.batch) batchSet.add(String(cr.batch).trim());
    });
    return Array.from(batchSet).sort((a, b) => {
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      if (!isNaN(na) && !isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });
  }, [directory, crs]);

  const sections = useMemo(() => {
    const s = new Set<string>();
    if (selectedBatch === "All") {
      Object.values(directory || {}).forEach((secList) =>
        secList.forEach((sec) => s.add(sec))
      );
      crs.forEach((cr) => {
        if (cr.section) s.add(String(cr.section).trim().toUpperCase());
      });
    } else {
      (directory?.[selectedBatch] || []).forEach((sec) => s.add(sec));
      crs.forEach((cr) => {
        if (String(cr.batch || "").trim() === selectedBatch && cr.section) {
          s.add(String(cr.section).trim().toUpperCase());
        }
      });
    }
    return Array.from(s).sort();
  }, [directory, selectedBatch, crs]);

  const filteredCrs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return crs.filter((cr) => {
      const matchesSearch =
        !q ||
        cr.name?.toLowerCase().includes(q) ||
        cr.batch?.toString().toLowerCase().includes(q) ||
        cr.section?.toLowerCase().includes(q) ||
        cr.department?.toLowerCase().includes(q) ||
        cr.studentId?.toLowerCase().includes(q);
      const matchesBatch =
        selectedBatch === "All" || String(cr.batch || "").trim() === selectedBatch;
      const matchesSection =
        selectedSection === "All" ||
        String(cr.section || "").trim().toUpperCase() === selectedSection.toUpperCase();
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
    Object.keys(groups).forEach((batch) => {
      groups[batch].sort((a, b) => {
        const secCmp = String(a.section || "").localeCompare(
          String(b.section || ""),
          undefined,
          { numeric: true, sensitivity: "base" }
        );
        if (secCmp !== 0) return secCmp;
        return String(a.name || "").localeCompare(String(b.name || ""));
      });
    });
    return groups;
  }, [filteredCrs]);

  useEffect(() => {
    if (selectedCR && !crs.some((c) => c.id === selectedCR.id)) {
      setSelectedCR(null);
    }
  }, [crs, selectedCR]);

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
        <label className="fl q max-w-xl mx-auto mb-6">
          <Search className="i" strokeWidth={1.7} />
          <input
            type="text"
            placeholder="Search CR name..."
            aria-label="Search CR name"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </label>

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
            options={[
              { value: "all", label: "All Departments" },
              ...departments.map(d => ({ value: d.id, label: `${d.shortName || d.id} - ${d.name}` })),
            ]}
            displayValue={
              selectedDeptId === "all"
                ? "ALL DEPARTMENTS"
                : (departments.find(d => d.id === selectedDeptId)?.name || selectedDeptId).toUpperCase()
            }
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
            {Object.keys(groupedCrs)
              .sort((a, b) => {
                const na = parseInt(a, 10);
                const nb = parseInt(b, 10);
                if (!isNaN(na) && !isNaN(nb)) return na - nb;
                return a.localeCompare(b);
              })
              .map((batch, batchIdx) => (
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
  const showPhoto = Boolean(cr.photo && !imgError);
  const avatarBg = getAvatarColor(cr.email || displayName);

  return (
    <div 
      className="bg-[var(--card)] border border-[var(--border)] hover:border-[var(--fg)]/50 rounded-[18px] p-3.5 sm:p-4 flex items-center gap-3.5 cursor-pointer transition-all shadow-xs group"
      onClick={onClick}
    >
      <div
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-[var(--border)] flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden"
        style={!showPhoto ? { backgroundColor: avatarBg } : undefined}
      >
        {showPhoto ? (
          <img 
            src={cr.photo} 
            alt={displayName} 
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover" 
          />
        ) : (
          <span className="text-white font-bold text-base sm:text-lg select-none">
            {displayName.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <h3 className="font-bold text-[var(--fg)] text-sm sm:text-base truncate">{displayName}</h3>
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok)] shrink-0" title="Verified CR" />
        </div>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {cr.department && (
            <span className="text-[10px] font-mono font-bold uppercase bg-[var(--fld)] text-[var(--muted)] px-1.5 py-0.5 rounded-[6px] border border-[var(--fbd)]">
              {cr.department}
            </span>
          )}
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
  const showPhoto = Boolean(cr.photo && !imgError);
  const avatarBg = getAvatarColor(cr.email || displayName);
  const phoneVal = cr.phone || cr.personalPhone || "";
  const whatsappVal = cr.whatsapp || cr.personalWhatsapp || "";
  const telegramVal = cr.telegramNumber || cr.telegram || "";
  const waDigits = whatsappVal.replace(/\D/g, "");
  const waHref = waDigits
    ? `https://wa.me/${waDigits.startsWith("01") && waDigits.length === 11 ? `88${waDigits}` : waDigits}`
    : "";
  const tgClean = telegramVal.trim();
  const tgDigits = tgClean.replace(/\D/g, "");
  const tgHref = tgClean
    ? tgClean.startsWith("http")
      ? tgClean
      : tgDigits.length >= 10 && !tgClean.startsWith("@")
        ? `https://t.me/+${tgDigits.startsWith("01") && tgDigits.length === 11 ? `88${tgDigits}` : tgDigits}`
        : `https://t.me/${tgClean.replace(/^@/, "")}`
    : "";

  return (
    <Drawer open={!!cr} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="bg-[var(--card)] border-[var(--border)] text-[var(--fg)] flex flex-col max-h-[88dvh] outline-none max-w-lg mx-auto w-full rounded-t-[20px] pt-0 px-0 shadow-2xl overflow-hidden">
        <div className="flex-1 min-h-0 w-full overflow-y-auto overscroll-contain hide-scrollbar px-5 sm:px-7 pt-5 pb-8">
          <div className="flex flex-col items-center w-full">
            <div
              className="w-20 h-20 rounded-full border-2 border-[var(--border)] overflow-hidden mb-3 flex items-center justify-center shrink-0"
              style={!showPhoto ? { backgroundColor: avatarBg } : undefined}
            >
              {showPhoto ? (
                <img 
                  src={cr.photo} 
                  alt={displayName} 
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover" 
                />
              ) : (
                <span className="text-white font-bold text-2xl select-none">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            
            <DrawerTitle className="text-xl sm:text-2xl font-bold text-center text-[var(--fg)] tracking-tight leading-tight font-['Bricolage_Grotesque',sans-serif]">
              {displayName}
            </DrawerTitle>
            <div className="flex items-center gap-2 mt-2 bg-[var(--fld)] px-3 py-1 rounded-[8px] border border-[var(--fbd)] shrink-0">
              <GraduationCap className="w-3.5 h-3.5 text-[var(--fg)] shrink-0" />
              <p className="text-[var(--fg)] text-xs font-semibold">
                {cr.department ? `${String(cr.department).toUpperCase()} · ` : ""}
                CR of {cr.batch}-{cr.section}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full mt-5 mb-5 shrink-0">
              <a
                href={phoneVal ? `tel:${phoneVal}` : undefined}
                aria-disabled={!phoneVal}
                className={`flex items-center justify-center gap-2 bg-[var(--fg)] text-[var(--bg)] py-2.5 rounded-[8px] font-semibold text-xs sm:text-sm transition-opacity ${
                  phoneVal ? "hover:opacity-90" : "opacity-45 pointer-events-none"
                }`}
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>Call CR</span>
              </a>
              <a
                href={cr.email ? `mailto:${cr.email}` : undefined}
                aria-disabled={!cr.email}
                className={`flex items-center justify-center gap-2 bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] py-2.5 rounded-[8px] font-semibold text-xs sm:text-sm transition-colors ${
                  cr.email ? "hover:border-[var(--fg)]/40" : "opacity-45 pointer-events-none"
                }`}
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Email CR</span>
              </a>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2">
              {cr.studentId && (
                <InfoCard icon={<IdCard className="w-4 h-4 text-[var(--fg)]" />} label="Student ID" value={cr.studentId} />
              )}
              {phoneVal && (
                <InfoCard icon={<Phone className="w-4 h-4 text-[var(--fg)]" />} label="Phone" value={phoneVal} />
              )}
              {cr.email && (
                <div className="sm:col-span-2 min-w-0">
                  <InfoCard icon={<Mail className="w-4 h-4 text-[var(--fg)]" />} label="Email" value={cr.email} />
                </div>
              )}
              
              {whatsappVal && (
                <SocialCard 
                  href={waHref} 
                  icon={<FaWhatsapp className="w-4 h-4 text-[var(--fg)]" />} 
                  label="WhatsApp" 
                  value={whatsappVal} 
                />
              )}
              
              {telegramVal && (
                <SocialCard 
                  href={tgHref} 
                  icon={<FaTelegramPlane className="w-4 h-4 text-[var(--fg)]" />} 
                  label="Telegram" 
                  value={telegramVal} 
                />
              )}
              
              {cr.facebookId && (
                <div className="sm:col-span-2 min-w-0">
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

  const baseClasses = "bg-[var(--fld)] border border-[var(--fbd)] hover:border-[var(--fg)]/40 rounded-[12px] p-3.5 flex items-center gap-3 transition-colors cursor-pointer w-full min-w-0";

  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={baseClasses}>
        {content}
      </a>
    );
  }

  return <div className={baseClasses}>{content}</div>;
}
