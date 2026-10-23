"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePersonalization } from "@/hooks/use-personalization";
import { useDepartments, useLiveVersionId, useDirectory, useClasses, useCourseMappings } from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import { ClassEntry, DayName, DAY_ORDER } from "@/lib/types";
import { findDepartment } from "@/lib/departments";
import { ChevronLeft, Plus, Trash2, Save, Search, BookOpen, Clock, MapPin, User, CheckCircle2, Blocks, LayoutGrid, List } from "lucide-react";
import { timeToMinutes, formatTime } from "@/lib/normalize";
import { useTrackVisit } from "@/lib/analytics";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { SiteFooter } from "@/components/SiteFooter";

export default function CustomRoutineBuilder() {
  const router = useRouter();
  useTrackVisit();
  const { savedCustomClasses, saveCustomClasses, isLoaded } = usePersonalization();
  const { departments, loading: deptsLoading } = useDepartments();

  const [deptId, setDeptId] = useState<string>("swe");
  const [batch, setBatch] = useState<string>("");
  const [section, setSection] = useState<string>("");
  const [cart, setCart] = useState<ClassEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [mobileTab, setMobileTab] = useState<"explorer" | "cart">("explorer");

  // Initialize cart from saved state
  useEffect(() => {
    if (isLoaded && savedCustomClasses) {
      setCart(savedCustomClasses);
    }
  }, [isLoaded, savedCustomClasses]);

  const department = findDepartment(departments, deptId);
  const { versionId } = useLiveVersionId(department.id);
  const { directory, loading: dirLoading } = useDirectory(versionId);
  const { mappings } = useCourseMappings(department.id);
  
  // Available batches and sections
  const batches = Object.keys(directory || {});
  const sections = directory?.[batch] || [];

  // Automatically select first batch/section when available
  useEffect(() => {
    if (batches.length > 0 && !batch) {
      setBatch(batches[0]);
    }
  }, [batches, batch]);

  useEffect(() => {
    if (sections.length > 0 && !section) {
      setSection(sections[0]);
    } else if (sections.length > 0 && !sections.includes(section)) {
      setSection(sections[0]);
    }
  }, [sections, section]);

  // Load classes for selected batch/section
  const { classes: availableClasses, loading: classesLoading } = useClasses(versionId, batch, section);

  // Filter classes by search query
  const filteredAvailableClasses = useMemo(() => {
    const mappedClasses = availableClasses.map(c => ({
      ...c,
      courseName: mappings[c.courseCode || ""] || c.courseName || "Unknown Course"
    }));
    if (!searchQuery) return mappedClasses;
    const lowerQ = searchQuery.toLowerCase();
    return mappedClasses.filter(c => 
      c.courseName?.toLowerCase().includes(lowerQ) ||
      c.courseCode?.toLowerCase().includes(lowerQ) ||
      c.teacher?.toLowerCase().includes(lowerQ) ||
      c.teacherInitials?.toLowerCase().includes(lowerQ)
    );
  }, [availableClasses, searchQuery, mappings]);

  const handleAddClass = (cls: ClassEntry) => {
    if (!cart.some(c => c.id === cls.id)) {
      setCart([...cart, cls]);
    }
  };

  const handleRemoveClass = (clsId: string) => {
    setCart(cart.filter(c => c.id !== clsId));
  };

  const handleSave = () => {
    saveCustomClasses(cart);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Group cart classes by day
  const groupedCart = useMemo(() => {
    const groups: Record<string, ClassEntry[]> = {};
    cart.forEach(c => {
      if (!groups[c.day]) groups[c.day] = [];
      groups[c.day].push(c);
    });
    
    // Sort classes within each day
    for (const d of Object.keys(groups)) {
      groups[d].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
      // Map names in the cart
      groups[d] = groups[d].map(c => ({
        ...c,
        courseName: mappings[c.courseCode || ""] || c.courseName || "Unknown Course"
      }));
    }
    
    return groups;
  }, [cart, mappings]);

  const isLoading = useMinLoadingTime(!isLoaded || deptsLoading);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Premium Header */}
      <div className="relative overflow-hidden bg-gradient-to-b from-primary/10 via-primary/5 to-background border-b border-border/40 pb-6 pt-6 px-4 shrink-0">
        <div className="absolute top-0 right-0 p-8 opacity-20 pointer-events-none">
          <Blocks className="w-48 h-48 text-primary rotate-12 blur-sm" />
        </div>
        
        <div className="container mx-auto max-w-6xl relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight mb-2">
              Custom <span className="text-primary">Routine</span>
            </h1>
            <p className="text-muted-foreground text-sm max-w-md">
              Mix and match classes from different batches and sections to build your personalized routine.
            </p>
          </div>

          <button 
            onClick={handleSave}
            disabled={cart.length === 0}
            className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-all shadow-sm active:scale-95
              ${cart.length > 0 
                ? savedSuccess 
                  ? "bg-green-500/20 text-green-600 border border-green-500/30" 
                  : "bg-primary text-primary-foreground hover:bg-primary/90" 
                : "bg-secondary text-muted-foreground opacity-50 cursor-not-allowed"}`}
          >
            {savedSuccess ? <CheckCircle2 className="h-5 w-5" /> : <Save className="h-5 w-5" />}
            {savedSuccess ? "Routine Saved!" : "Save My Routine"}
          </button>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="lg:hidden container mx-auto px-4 mt-6 shrink-0">
        <div className="flex bg-secondary/50 p-1.5 rounded-2xl border border-border/50">
          <button 
            onClick={() => setMobileTab("explorer")}
            className={`flex-1 flex justify-center items-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-all
              ${mobileTab === "explorer" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <LayoutGrid className="h-4 w-4" /> Explorer
          </button>
          <button 
            onClick={() => setMobileTab("cart")}
            className={`flex-1 flex justify-center items-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-all
              ${mobileTab === "cart" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <List className="h-4 w-4" /> My Cart ({cart.length})
          </button>
        </div>
      </div>

      {/* Main Content Workspace */}
      <div className="flex-1 container mx-auto max-w-6xl px-4 pt-6 pb-28 overflow-hidden">
        <div className="grid lg:grid-cols-2 gap-8 h-full">
          
          {/* Left Column: Explorer (Hidden on mobile if tab is cart) */}
          <div className={`flex-col h-[calc(100vh-320px)] lg:h-[calc(100vh-230px)] border border-border/50 rounded-[2rem] bg-card shadow-sm overflow-hidden flex ${mobileTab !== 'explorer' ? 'hidden lg:flex' : ''}`}>
            <div className="p-5 border-b border-border/50 bg-secondary/20 shrink-0">
              <h2 className="text-lg font-black mb-4 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                Find Classes
              </h2>
              
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-1">Dept</label>
                  <select 
                    value={deptId}
                    onChange={(e) => setDeptId(e.target.value)}
                    className="bg-background border border-border/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all font-semibold appearance-none"
                  >
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{formatDeptName(d)}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-1">Batch</label>
                  <select 
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    disabled={dirLoading}
                    className="bg-background border border-border/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all font-semibold appearance-none disabled:opacity-50"
                  >
                    {batches.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-1">Section</label>
                  <select 
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    disabled={dirLoading}
                    className="bg-background border border-border/50 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all font-semibold appearance-none disabled:opacity-50"
                  >
                    {sections.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input 
                  type="text" 
                  placeholder="Search code, name, teacher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-background border border-border/50 rounded-xl pl-10 pr-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all font-medium"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-background/50">
              {classesLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : filteredAvailableClasses.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground bg-card border border-border/50 rounded-2xl">
                  No classes found matching your criteria.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {filteredAvailableClasses.map(cls => {
                    const inCart = cart.some(c => c.id === cls.id);
                    return (
                      <div 
                        key={cls.id} 
                        className={`p-4 rounded-[1.25rem] border transition-all relative overflow-hidden group ${inCart ? 'border-primary/50 bg-primary/5' : 'border-border/50 bg-card hover:border-primary/30 hover:shadow-sm'}`}
                      >
                        {inCart && <div className="absolute top-0 right-0 w-16 h-16 bg-primary/10 rounded-bl-full pointer-events-none" />}
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span className="text-[10px] font-extrabold px-2 py-0.5 bg-secondary text-secondary-foreground rounded-md uppercase tracking-wider">
                                {cls.day}
                              </span>
                              <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {formatTime(cls.startTime)} - {formatTime(cls.endTime)}
                              </span>
                            </div>
                            <h3 className="font-bold text-[15px] text-foreground mt-1 leading-tight truncate">
                              {cls.courseName || "Unknown Course"}
                            </h3>
                            <p className="text-xs font-semibold text-muted-foreground mt-0.5">{cls.courseCode}</p>
                            
                            <div className="flex flex-wrap items-center gap-3 mt-3">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded-md font-semibold">
                                <User className="h-3 w-3" /> {cls.teacherInitials}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-semibold">
                                <MapPin className="h-3.5 w-3.5 text-primary/70" /> {cls.room}
                              </div>
                            </div>
                          </div>
                          
                          <button
                            onClick={() => inCart ? handleRemoveClass(cls.id) : handleAddClass(cls)}
                            className={`shrink-0 h-11 w-11 flex items-center justify-center rounded-2xl transition-all active:scale-90
                              ${inCart ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}
                            title={inCart ? "Remove from routine" : "Add to routine"}
                          >
                            {inCart ? <Trash2 className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Custom Routine Preview */}
          <div className={`flex-col h-[calc(100vh-320px)] lg:h-[calc(100vh-230px)] border border-border/50 rounded-[2rem] bg-gradient-to-br from-secondary/30 to-background shadow-sm overflow-hidden flex ${mobileTab !== 'cart' ? 'hidden lg:flex' : ''}`}>
            <div className="p-5 border-b border-border/50 bg-card shrink-0">
              <h2 className="text-lg font-black flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  My Routine Cart
                </span>
                <span className="text-xs font-bold bg-primary/10 text-primary px-3 py-1.5 rounded-full">
                  {cart.length} Classes Added
                </span>
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-50">
                  <div className="p-6 bg-secondary/50 rounded-full mb-2">
                    <Blocks className="h-12 w-12 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">Your cart is empty</h3>
                    <p className="text-sm text-muted-foreground max-w-[250px] mx-auto mt-2">
                      Select classes from the Explorer panel to start building your personalized routine.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  {DAY_ORDER.filter(day => groupedCart[day] && groupedCart[day].length > 0).map(day => (
                    <div key={day} className="space-y-3 bg-card border border-border/50 p-4 rounded-[1.5rem] shadow-sm">
                      <h3 className="font-black text-lg text-foreground px-2">
                        {day}
                      </h3>
                      <div className="flex flex-col gap-2 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border/80 before:to-transparent">
                        {groupedCart[day].map(cls => (
                          <div key={cls.id} className="relative flex items-center group is-active py-1">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full border-4 border-card bg-primary/10 text-primary z-10 shrink-0 ml-1">
                              <div className="w-2 h-2 rounded-full bg-primary" />
                            </div>
                            
                            <div className="ml-3 flex-1 bg-secondary/30 hover:bg-secondary/50 border border-border/50 p-3.5 rounded-2xl transition-all relative overflow-hidden group/card">
                              <div className="absolute top-2 right-2 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                <button 
                                  onClick={() => handleRemoveClass(cls.id)}
                                  className="p-1.5 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 active:scale-90 transition-all"
                                  title="Remove"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              
                              <div className="flex items-center gap-2 mb-1.5 pr-8">
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 bg-primary/10 text-primary rounded-md tracking-wider">
                                  {cls.batch}-{cls.section}
                                </span>
                                <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> {formatTime(cls.startTime)} - {formatTime(cls.endTime)}
                                </span>
                              </div>
                              <h4 className="font-bold text-[13px] text-foreground leading-tight pr-8">
                                {cls.courseName || cls.courseCode}
                              </h4>
                              <div className="flex items-center gap-3 mt-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                <span className="flex items-center gap-1"><User className="h-3 w-3 text-primary/70" /> {cls.teacherInitials}</span>
                                <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-primary/70" /> {cls.room}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
