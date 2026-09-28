"use client";

import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, Search, GraduationCap, Calendar, Users, Phone, Mail, IdCard } from "lucide-react";
import { FaTelegramPlane, FaWhatsapp, FaFacebook } from "react-icons/fa";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import { useActiveVersionId, useDepartments, useDirectory } from "@/lib/db";
import { DEFAULT_DEPARTMENT } from "@/lib/departments";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Drawer, DrawerContent } from "@/components/ui/drawer";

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
          name: data[key].name || data[key].userName,
          email: data[key].email || data[key].userEmail,
          photo: data[key].photo || data[key].userPhoto,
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

  const colors = [
    "bg-red-500/20 text-red-500",
    "bg-blue-500/20 text-blue-500",
    "bg-emerald-500/20 text-emerald-500",
    "bg-amber-500/20 text-amber-500",
    "bg-purple-500/20 text-purple-500",
    "bg-pink-500/20 text-pink-500",
    "bg-indigo-500/20 text-indigo-500",
    "bg-cyan-500/20 text-cyan-500",
  ];

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/40 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-4">
          <Link href="/menu" className="p-2 -ml-2 rounded-full hover:bg-secondary/80 transition-colors">
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </Link>
          <h1 className="text-lg sm:text-xl font-bold hidden sm:block">CR Info List</h1>
          <h1 className="text-lg font-bold sm:hidden">CRs</h1>
        </div>
        
        <div className="relative flex-1 max-w-xs ml-2 sm:ml-4">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-muted-foreground" />
          </div>
          <input
            type="text"
            placeholder="Search name..."
            className="w-full bg-secondary/50 border border-border/40 text-foreground text-sm rounded-full pl-9 pr-4 py-2 focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        {/* Filters */}
        <div className="grid grid-cols-3 gap-2 items-center">
          <div className="bg-secondary/50 rounded-[16px] border border-border/40 flex flex-col sm:flex-row items-start sm:items-center px-2 py-1 sm:p-0">
            <span className="text-muted-foreground text-[10px] sm:text-[13px] pl-1 sm:pl-3 whitespace-nowrap">Dept</span>
            <Select 
              value={selectedDeptId} 
              onValueChange={(val) => {
                setSelectedDeptId(val);
                setSelectedBatch("All");
                setSelectedSection("All");
              }}
            >
              <SelectTrigger className="h-8 sm:h-10 w-full bg-transparent border-none shadow-none text-foreground text-[11px] sm:text-[13px] font-bold focus:ring-0 px-1 sm:px-2">
                <span className="truncate block w-full text-left">
                  {(departments.find(d => d.id === selectedDeptId)?.shortName || selectedDeptId).toUpperCase()}
                </span>
              </SelectTrigger>
              <SelectContent>
                {departments.map(d => (
                  <SelectItem key={d.id} value={d.id}>{d.shortName || d.id} - {d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="bg-secondary/50 rounded-[16px] border border-border/40 flex flex-col sm:flex-row items-start sm:items-center px-2 py-1 sm:p-0">
            <span className="text-muted-foreground text-[10px] sm:text-[13px] pl-1 sm:pl-3 whitespace-nowrap">Batch</span>
            <Select 
              value={selectedBatch} 
              onValueChange={(val) => {
                setSelectedBatch(val);
                setSelectedSection("All");
              }}
            >
              <SelectTrigger className="h-8 sm:h-10 w-full bg-transparent border-none shadow-none text-foreground text-[11px] sm:text-[13px] font-bold focus:ring-0 px-1 sm:px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All</SelectItem>
                {batches.map(b => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="bg-secondary/50 rounded-[16px] border border-border/40 flex flex-col sm:flex-row items-start sm:items-center px-2 py-1 sm:p-0">
            <span className="text-muted-foreground text-[10px] sm:text-[13px] pl-1 sm:pl-3 whitespace-nowrap">Section</span>
            <Select 
              value={selectedSection} 
              onValueChange={setSelectedSection}
              disabled={selectedBatch === "All"}
            >
              <SelectTrigger className="h-10 bg-transparent border-none shadow-none text-foreground text-[13px] font-bold focus:ring-0 px-2 flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All</SelectItem>
                {sections.map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredCrs.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground text-sm">
            No CRs found.
          </div>
        ) : (
          <div className="space-y-6 mt-6">
            {Object.keys(groupedCrs).sort((a, b) => parseInt(a) - parseInt(b)).map(batch => (
              <div key={batch}>
                <h2 className="text-primary font-bold text-sm mb-3">Batch {batch}</h2>
                <div className="space-y-2">
                  {groupedCrs[batch].map((cr, idx) => {
                    const initial = cr.name ? cr.name.charAt(0).toUpperCase() : "?";
                    const colorClass = colors[idx % colors.length];
                    
                    return (
                      <div 
                        key={cr.id} 
                        className="bg-card border border-border/40 rounded-[20px] p-3 flex items-center gap-4 cursor-pointer active:scale-[0.98] transition-transform"
                        onClick={() => setSelectedCR(cr)}
                      >
                        {cr.photo ? (
                          <img src={cr.photo} alt={cr.name} width={48} height={48} loading="lazy" className="w-12 h-12 rounded-full object-cover shrink-0 border border-border/50" />
                        ) : (
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg shrink-0 ${colorClass}`}>
                            {initial}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground text-base truncate">{cr.name || "Unknown"}</h3>
                          <p className="text-xs text-muted-foreground font-medium mt-0.5">
                            {cr.batch ? `${cr.batch}-${cr.section || 'Unknown'}` : 'N/A'} {cr.shift ? `(${cr.shift})` : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Drawer open={!!selectedCR} onOpenChange={(open) => !open && setSelectedCR(null)}>
        <DrawerContent className="bg-card border-none text-foreground flex flex-col h-auto max-h-[90vh] outline-none max-w-lg mx-auto w-full rounded-t-[32px] pb-8 pt-0 px-0">
          {selectedCR && (
            <div className="w-full h-full relative">
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 z-50">
                {selectedCR.photo ? (
                  <img src={selectedCR.photo} alt={selectedCR.name} width={96} height={96} loading="lazy" className="w-24 h-24 rounded-full object-cover border-4 border-card bg-card" />
                ) : (
                  <div className="w-24 h-24 rounded-full flex items-center justify-center font-bold text-3xl border-4 border-card bg-blue-600 text-white shadow-lg">
                    {selectedCR.name ? selectedCR.name.charAt(0).toUpperCase() : "?"}
                  </div>
                )}
              </div>
              <div className="pt-14 px-4 sm:px-6 flex flex-col items-center overflow-y-auto hide-scrollbar w-full">
              
              <h2 className="text-xl font-bold mt-2 text-center text-foreground">{selectedCR.name || "Unknown"}</h2>
              <p className="text-blue-500 text-xs mt-1 text-center font-medium bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/20">CR of {selectedCR.batch}-{selectedCR.section}</p>

              <div className="grid grid-cols-2 gap-3 w-full mt-5 mb-5">
                <a href={`tel:${selectedCR.personalPhone || selectedCR.phone}`} className="flex flex-col items-center justify-center gap-1 bg-secondary/60 hover:bg-secondary border border-border/50 text-foreground py-2.5 rounded-2xl font-semibold transition-colors">
                  <Phone className="w-5 h-5 text-emerald-500 fill-emerald-500/20" />
                  <span className="text-sm">Call</span>
                </a>
                <a href={`mailto:${selectedCR.email}`} className="flex flex-col items-center justify-center gap-1 bg-secondary/60 hover:bg-secondary border border-border/50 text-foreground py-2.5 rounded-2xl font-semibold transition-colors">
                  <Mail className="w-5 h-5 text-blue-500 fill-blue-500/20" />
                  <span className="text-sm">Email</span>
                </a>
              </div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 pb-4">
                {selectedCR.studentId && (
                  <div className="bg-background border border-border/50 rounded-xl p-3 flex items-center gap-3 hover:border-border transition-colors">
                    <div className="bg-muted p-2 rounded-full">
                      <IdCard className="w-4 h-4 text-foreground/80 shrink-0" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium text-sm">{selectedCR.studentId}</p>
                      <p className="text-muted-foreground text-[10px] mt-0.5">Student ID</p>
                    </div>
                  </div>
                )}
                {selectedCR.personalPhone && (
                  <div className="bg-background border border-border/50 rounded-xl p-3 flex items-center gap-3 hover:border-border transition-colors">
                    <div className="bg-muted p-2 rounded-full">
                      <Phone className="w-4 h-4 text-foreground/80 shrink-0" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium text-sm">{selectedCR.personalPhone}</p>
                      <p className="text-muted-foreground text-[10px] mt-0.5">Phone</p>
                    </div>
                  </div>
                )}
                {selectedCR.email && (
                  <div className="bg-background border border-border/50 rounded-xl p-3 flex items-center gap-3 hover:border-border transition-colors sm:col-span-2">
                    <div className="bg-muted p-2 rounded-full">
                      <Mail className="w-4 h-4 text-foreground/80 shrink-0" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium text-sm truncate">{selectedCR.email}</p>
                      <p className="text-muted-foreground text-[10px] mt-0.5">Email</p>
                    </div>
                  </div>
                )}
                {selectedCR.personalWhatsapp && (
                  <a href={`https://wa.me/${selectedCR.personalWhatsapp}`} target="_blank" rel="noopener noreferrer" className="bg-background border border-border/50 rounded-xl p-3 flex items-center gap-3 hover:border-emerald-500/50 hover:bg-emerald-500/5 active:scale-[0.98] transition-all block group">
                    <div className="bg-emerald-500/10 p-2 rounded-full group-hover:bg-emerald-500/20 transition-colors">
                      <FaWhatsapp className="w-4 h-4 text-emerald-500 shrink-0" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium text-sm">{selectedCR.personalWhatsapp}</p>
                      <p className="text-muted-foreground text-[10px] mt-0.5">WhatsApp</p>
                    </div>
                  </a>
                )}
                {selectedCR.telegramNumber && (
                  <div className="bg-background border border-border/50 rounded-xl p-3 flex items-center gap-3 hover:border-blue-500/50 hover:bg-blue-500/5 transition-colors">
                    <div className="bg-[#0088cc]/10 p-2 rounded-full">
                      <FaTelegramPlane className="w-4 h-4 text-[#0088cc] shrink-0" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium text-sm">{selectedCR.telegramNumber}</p>
                      <p className="text-muted-foreground text-[10px] mt-0.5">Telegram</p>
                    </div>
                  </div>
                )}
                {selectedCR.facebookId && (
                  <a href={selectedCR.facebookId.includes('http') ? selectedCR.facebookId : `https://${selectedCR.facebookId}`} target="_blank" rel="noopener noreferrer" className="bg-background border border-border/50 rounded-xl p-3 flex items-center gap-3 hover:border-blue-500/50 hover:bg-blue-500/5 active:scale-[0.98] transition-all block group sm:col-span-2">
                    <div className="bg-blue-500/10 p-2 rounded-full group-hover:bg-blue-500/20 transition-colors">
                      <FaFacebook className="w-4 h-4 text-blue-500 shrink-0" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium text-sm">View Facebook Profile</p>
                      <p className="text-muted-foreground text-[10px] mt-0.5">Social Media</p>
                    </div>
                  </a>
                )}
              </div>
            </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </div>
  );
}
