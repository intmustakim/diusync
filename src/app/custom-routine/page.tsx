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
import { SearchableDropdown } from "@/components/ui/SearchableDropdown";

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
    <div className="min-h-screen w-full bg-background flex flex-col items-center">
      {/* Header */}
      <div className="border-b border-[var(--border)] pb-8 pt-8 px-4 shrink-0 w-full flex justify-center bg-[var(--bg)]">
        <div className="container mx-auto max-w-6xl flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--card)] border border-[var(--border)] text-[var(--muted)] mb-3 shadow-xs">
              <Blocks className="h-3.5 w-3.5 text-[var(--fg)]" />
              Timetable builder
            </span>
            <h1 className="font-['Bricolage_Grotesque',sans-serif] text-3xl font-extrabold sm:text-4xl tracking-tight text-[var(--fg)]">
              Custom Routine
            </h1>
            <p className="text-[var(--muted)] text-sm max-w-md mt-1 leading-relaxed">
              Mix and match classes from different batches and sections to build your personalized routine.
            </p>
          </div>

          <button 
            onClick={handleSave}
            disabled={cart.length === 0}
            className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-[8px] text-xs font-semibold transition-all shadow-xs cursor-pointer
              ${cart.length > 0 
                ? savedSuccess 
                  ? "bg-[var(--card)] text-[var(--ok)] border border-[var(--border)]" 
                  : "bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 active:scale-[0.98]" 
                : "border border-[var(--border)] bg-[var(--fld)] text-[var(--muted)] opacity-40 cursor-not-allowed"}`}
          >
            {savedSuccess ? <CheckCircle2 className="h-4 w-4 text-[var(--ok)]" /> : <Save className="h-4 w-4" />}
            {savedSuccess ? "Routine Saved!" : "Save My Routine"}
          </button>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="lg:hidden container mx-auto max-w-6xl w-full px-4 mt-6 shrink-0">
        <div className="flex bg-[var(--fld)] p-1 rounded-[10px] border border-[var(--fbd)] gap-1">
          <button 
            onClick={() => setMobileTab("explorer")}
            className={`flex-1 flex justify-center items-center gap-2 py-2 rounded-[7px] font-semibold text-xs transition-colors
              ${mobileTab === "explorer" ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}
          >
            <LayoutGrid className="h-4 w-4" /> Explorer
          </button>
          <button 
            onClick={() => setMobileTab("cart")}
            className={`flex-1 flex justify-center items-center gap-2 py-2 rounded-[7px] font-semibold text-xs transition-colors
              ${mobileTab === "cart" ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}
          >
            <List className="h-4 w-4" /> My Cart ({cart.length})
          </button>
        </div>
      </div>

      {/* Main Content Workspace */}
      <div className="flex-1 container mx-auto max-w-6xl w-full px-4 pt-6 pb-28 overflow-hidden">
        <div className="grid lg:grid-cols-2 gap-8 h-full">
          
          {/* Left Column: Explorer */}
          <div className={`flex-col h-[calc(100vh-320px)] lg:h-[calc(100vh-230px)] border border-[var(--border)] rounded-[18px] bg-[var(--card)] shadow-xs overflow-hidden flex ${mobileTab !== 'explorer' ? 'hidden lg:flex' : ''}`}>
            <div className="p-5 border-b border-[var(--border)] bg-[var(--fld)] shrink-0">
              <h2 className="text-sm font-bold mb-3 flex items-center gap-2 text-[var(--fg)]">
                <BookOpen className="h-4 w-4 text-[var(--muted)]" />
                Find Classes
              </h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
                <SearchableDropdown
                  label="Dept"
                  value={deptId}
                  onChange={(val) => setDeptId(val)}
                  options={departments.map((d) => ({
                    value: d.id,
                    label: formatDeptName(d),
                  }))}
                  placeholder="Select Dept"
                  searchPlaceholder="Search dept..."
                  triggerClassName="h-[40px] text-xs rounded-[10px]"
                />
                <SearchableDropdown
                  label="Batch"
                  value={batch}
                  onChange={(val) => setBatch(val)}
                  disabled={dirLoading}
                  options={batches.map((b) => ({
                    value: b,
                    label: `Batch ${b}`,
                  }))}
                  placeholder={dirLoading ? "Loading..." : "Select Batch"}
                  searchPlaceholder="Search batch..."
                  triggerClassName="h-[40px] text-xs rounded-[10px]"
                />
                <SearchableDropdown
                  label="Section"
                  value={section}
                  onChange={(val) => setSection(val)}
                  disabled={dirLoading || !batch}
                  options={sections.map((s) => ({
                    value: s,
                    label: `Sec ${s}`,
                  }))}
                  placeholder="Select Section"
                  searchPlaceholder="Search sec..."
                  triggerClassName="h-[40px] text-xs rounded-[10px]"
                />
              </div>

              <label className="flex items-center gap-2.5 w-full bg-[var(--sub)] border-2 border-transparent rounded-[14px] px-3 h-11 focus-within:border-[var(--fg)] transition-colors cursor-text">
                <Search className="h-4 w-4 text-[var(--mut)] shrink-0" />
                <input 
                  type="text" 
                  placeholder="Search code, name, teacher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 min-w-0 bg-transparent text-xs focus:outline-none font-medium text-[var(--fg)] placeholder:text-[var(--mut)]"
                />
              </label>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-[var(--card)]">
              {classesLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--fg)] border-t-transparent" />
                </div>
              ) : filteredAvailableClasses.length === 0 ? (
                <div className="text-center py-10 text-[var(--muted)] bg-[var(--fld)] border border-[var(--border)] rounded-[12px] text-xs">
                  No classes found matching your criteria.
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {filteredAvailableClasses.map(cls => {
                    const inCart = cart.some(c => c.id === cls.id);
                    return (
                      <div 
                        key={cls.id} 
                        className={`p-3.5 rounded-[14px] border transition-all ${inCart ? 'border-[var(--fg)]/60 bg-[var(--fld)]' : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--fg)]/40'}`}
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-[var(--fld)] border border-[var(--border)] text-[var(--fg)] rounded-[4px]">
                                {cls.day}
                              </span>
                              <span className="text-xs font-mono font-medium text-[var(--muted)] flex items-center gap-1 tabular-nums">
                                <Clock className="h-3 w-3" /> {formatTime(cls.startTime)} - {formatTime(cls.endTime)}
                              </span>
                            </div>
                            <h3 className="font-bold text-xs sm:text-sm text-[var(--fg)] leading-tight truncate">
                              {cls.courseName || "Unknown Course"}
                            </h3>
                            <p className="text-xs font-mono text-[var(--muted)] mt-0.5">{cls.courseCode}</p>
                            
                            <div className="flex flex-wrap items-center gap-2.5 mt-2">
                              <div className="flex items-center gap-1 text-xs text-[var(--muted)] bg-[var(--fld)] px-2 py-0.5 rounded-[4px] font-medium">
                                <User className="h-3 w-3" /> {cls.teacherInitials}
                              </div>
                              <div className="flex items-center gap-1 text-xs text-[var(--muted)] font-medium">
                                <MapPin className="h-3 w-3 text-[var(--muted)]" /> {cls.room}
                              </div>
                            </div>
                          </div>
                          
                          <button
                            onClick={() => inCart ? handleRemoveClass(cls.id) : handleAddClass(cls)}
                            className={`shrink-0 h-9 w-9 flex items-center justify-center rounded-[8px] border transition-colors cursor-pointer
                              ${inCart ? 'border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20' : 'border-[var(--border)] bg-[var(--fld)] text-[var(--fg)] hover:bg-[var(--fg)] hover:text-[var(--bg)]'}`}
                            title={inCart ? "Remove from routine" : "Add to routine"}
                          >
                            {inCart ? <Trash2 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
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
          <div className={`flex-col h-[calc(100vh-320px)] lg:h-[calc(100vh-230px)] border border-[var(--border)] rounded-[18px] bg-[var(--card)] shadow-xs overflow-hidden flex ${mobileTab !== 'cart' ? 'hidden lg:flex' : ''}`}>
            <div className="p-5 border-b border-[var(--border)] bg-[var(--fld)] shrink-0">
              <h2 className="text-sm font-bold flex items-center justify-between text-[var(--fg)] gap-2">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--ok)] shrink-0" />
                  <span>My Routine Cart</span>
                </span>
                <span className="text-xs font-mono font-bold bg-[var(--card)] border border-[var(--border)] text-[var(--fg)] px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 tabular-nums">
                  {cart.length} {cart.length === 1 ? "Class" : "Classes"}
                </span>
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-3 opacity-60">
                  <div className="p-4 bg-[var(--fld)] rounded-full mb-1">
                    <Blocks className="h-8 w-8 text-[var(--muted)]" />
                  </div>
                  <div>
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] font-bold text-sm text-[var(--fg)]">Your cart is empty</h3>
                    <p className="text-xs text-[var(--muted)] max-w-[220px] mx-auto mt-1">
                      Select classes from the Explorer panel to start building your personalized routine.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {DAY_ORDER.filter(day => groupedCart[day] && groupedCart[day].length > 0).map(day => (
                    <div key={day} className="space-y-2 bg-[var(--fld)] border border-[var(--border)] p-3.5 rounded-[14px]">
                      <h3 className="font-['Bricolage_Grotesque',sans-serif] font-bold text-xs text-[var(--fg)] px-1">
                        {day}
                      </h3>
                      <div className="flex flex-col gap-2">
                        {groupedCart[day].map(cls => (
                          <div key={cls.id} className="bg-[var(--card)] border border-[var(--border)] p-3 rounded-[10px] relative group/card">
                            <div className="absolute top-2 right-2">
                              <button 
                                onClick={() => handleRemoveClass(cls.id)}
                                className="p-1 text-[var(--muted)] hover:text-rose-500 rounded transition-colors cursor-pointer"
                                title="Remove"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            
                            <div className="flex items-center gap-2 mb-1 pr-6">
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-[var(--fld)] border border-[var(--border)] text-[var(--fg)] rounded-[4px]">
                                {cls.batch}-{cls.section}
                              </span>
                              <span className="text-xs font-mono font-medium text-[var(--muted)] flex items-center gap-1 tabular-nums">
                                <Clock className="h-3 w-3" /> {formatTime(cls.startTime)} - {formatTime(cls.endTime)}
                              </span>
                            </div>
                            <h4 className="font-bold text-xs text-[var(--fg)] leading-tight pr-6">
                              {cls.courseName || cls.courseCode}
                            </h4>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-[var(--muted)] font-medium">
                              <span className="flex items-center gap-1"><User className="h-3 w-3" /> {cls.teacherInitials}</span>
                              <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-[var(--muted)]" /> {cls.room}</span>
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
