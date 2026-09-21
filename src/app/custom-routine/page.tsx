"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePersonalization } from "@/hooks/use-personalization";
import { useDepartments, useLiveVersionId, useDirectory, useClasses } from "@/lib/db";
import { ClassEntry, DayName, DAY_ORDER } from "@/lib/types";
import { findDepartment } from "@/lib/departments";
import { ChevronLeft, Plus, Trash2, Save, Search, BookOpen, Clock, MapPin, User, CheckCircle2 } from "lucide-react";
import { timeToMinutes } from "@/lib/normalize";

export default function CustomRoutineBuilder() {
  const router = useRouter();
  const { savedCustomClasses, saveCustomClasses, isLoaded } = usePersonalization();
  const { departments, loading: deptsLoading } = useDepartments();

  const [deptId, setDeptId] = useState<string>("swe");
  const [batch, setBatch] = useState<string>("");
  const [section, setSection] = useState<string>("");
  const [cart, setCart] = useState<ClassEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Initialize cart from saved state
  useEffect(() => {
    if (isLoaded && savedCustomClasses) {
      setCart(savedCustomClasses);
    }
  }, [isLoaded, savedCustomClasses]);

  const department = findDepartment(departments, deptId);
  const { versionId } = useLiveVersionId(department.id);
  const { directory, loading: dirLoading } = useDirectory(versionId);
  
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
    if (!searchQuery) return availableClasses;
    const lowerQ = searchQuery.toLowerCase();
    return availableClasses.filter(c => 
      c.courseName?.toLowerCase().includes(lowerQ) ||
      c.courseCode?.toLowerCase().includes(lowerQ) ||
      c.teacher?.toLowerCase().includes(lowerQ) ||
      c.teacherInitials?.toLowerCase().includes(lowerQ)
    );
  }, [availableClasses, searchQuery]);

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
    }
    
    return groups;
  }, [cart]);

  if (!isLoaded || deptsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/40">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => router.back()} 
              className="p-2 hover:bg-secondary rounded-full transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-bold">Custom Routine Builder</h1>
          </div>
          <button 
            onClick={handleSave}
            disabled={cart.length === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all
              ${cart.length > 0 
                ? savedSuccess 
                  ? "bg-green-500/20 text-green-600 border border-green-500/30" 
                  : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm" 
                : "bg-secondary text-muted-foreground opacity-50 cursor-not-allowed"}`}
          >
            {savedSuccess ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {savedSuccess ? "Saved!" : "Save Routine"}
          </button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 grid lg:grid-cols-2 gap-8 h-[calc(100vh-64px)] overflow-hidden">
        
        {/* Left Column: Explorer */}
        <div className="flex flex-col h-full overflow-hidden border border-border/40 rounded-3xl bg-card shadow-sm">
          <div className="p-6 border-b border-border/40 bg-secondary/10">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              Find Classes
            </h2>
            
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Dept</label>
                <select 
                  value={deptId}
                  onChange={(e) => setDeptId(e.target.value)}
                  className="bg-background border border-border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                >
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.shortName || d.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Batch</label>
                <select 
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  disabled={dirLoading}
                  className="bg-background border border-border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                >
                  {batches.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Section</label>
                <select 
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  disabled={dirLoading}
                  className="bg-background border border-border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                >
                  {sections.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search by course code, name, teacher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            {classesLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : filteredAvailableClasses.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No classes found.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredAvailableClasses.map(cls => {
                  const inCart = cart.some(c => c.id === cls.id);
                  return (
                    <div 
                      key={cls.id} 
                      className={`p-4 rounded-2xl border transition-all ${inCart ? 'border-primary/50 bg-primary/5' : 'border-border/50 bg-background hover:border-primary/30 hover:shadow-sm'}`}
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold px-2 py-0.5 bg-secondary text-secondary-foreground rounded-md uppercase tracking-wider">
                              {cls.day}
                            </span>
                            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {cls.startTime} - {cls.endTime}
                            </span>
                          </div>
                          <h3 className="font-bold text-[15px] text-foreground mt-2 leading-tight">
                            {cls.courseCode}: {cls.courseName || "Unknown Course"}
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 mt-3">
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded-md">
                              <User className="h-3 w-3" /> {cls.teacherInitials}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded-md">
                              <MapPin className="h-3 w-3" /> {cls.room}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => inCart ? handleRemoveClass(cls.id) : handleAddClass(cls)}
                          className={`shrink-0 h-10 w-10 flex items-center justify-center rounded-xl transition-colors
                            ${inCart ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}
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
        <div className="flex flex-col h-full overflow-hidden border border-border/40 rounded-3xl bg-secondary/5 shadow-sm">
          <div className="p-6 border-b border-border/40 bg-card">
            <h2 className="text-xl font-bold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                My Cart
              </span>
              <span className="text-sm font-semibold bg-primary/10 text-primary px-3 py-1 rounded-full">
                {cart.length} Classes
              </span>
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-50">
                <BookOpen className="h-16 w-16 text-muted-foreground" />
                <div>
                  <h3 className="font-bold text-lg">Your cart is empty</h3>
                  <p className="text-sm text-muted-foreground max-w-[250px] mx-auto mt-2">
                    Select classes from the left panel to build your custom routine.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-8">
                {DAY_ORDER.filter(day => groupedCart[day] && groupedCart[day].length > 0).map(day => (
                  <div key={day} className="space-y-4">
                    <h3 className="font-bold text-lg text-foreground border-b border-border/50 pb-2">
                      {day}
                    </h3>
                    <div className="flex flex-col gap-3">
                      {groupedCart[day].map(cls => (
                        <div key={cls.id} className="relative group bg-card p-4 rounded-2xl border border-border/50 shadow-sm">
                          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={() => handleRemoveClass(cls.id)}
                              className="p-1.5 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-[11px] font-bold px-2 py-0.5 bg-primary/10 text-primary rounded-md tracking-wider">
                              {cls.batch} - {cls.section}
                            </span>
                            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {cls.startTime} - {cls.endTime}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm text-foreground leading-tight pr-8">
                            {cls.courseCode}: {cls.courseName || "Unknown"}
                          </h4>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><User className="h-3 w-3" /> {cls.teacherInitials}</span>
                            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {cls.room}</span>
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
  );
}
