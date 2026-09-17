"use client";

import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Mail, Phone, User, GraduationCap, Building2 } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useTeachers, useDepartments } from "@/lib/db";
import type { Teacher } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

function getDesignationRank(designation?: string): number {
  if (!designation) return 100;
  const d = designation.toLowerCase();
  if (d.includes("associate dean")) return 2;
  if (d.includes("dean")) return 1;
  if (d.includes("professor & head")) return 3;
  if (d.includes("professor & director")) return 4;
  if (d.includes("associate professor")) return 6;
  if (d.includes("assistant professor")) return 7;
  if (d.includes("professor")) return 5;
  if (d.includes("senior lecturer")) return 8;
  if (d.includes("lecturer")) return 9;
  return 50;
}

export default function FacultyPage() {
  const { teachers, loading: teachersLoading } = useTeachers();
  const { departments, loading: deptsLoading } = useDepartments();
  const [selectedDept, setSelectedDept] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Get unique departments from teachers to ensure we only show tabs that have teachers
  const availableDepts = useMemo(() => {
    const deptSet = new Set<string>();
    teachers.forEach((t: Teacher) => {
      if (t.department) deptSet.add(t.department);
    });
    
    // Convert department IDs to names where possible
    return Array.from(deptSet).sort().map(deptId => {
      const found = departments.find(d => d.id === deptId || d.shortName === deptId);
      return {
        id: deptId,
        label: found ? (found.shortName || found.name) : deptId
      };
    });
  }, [teachers, departments]);

  const filteredTeachers = useMemo(() => {
    let list = teachers;
    if (selectedDept !== "All") {
      list = teachers.filter((t: Teacher) => t.department === selectedDept);
    }
    
    if (debouncedQuery.trim() !== "") {
      const q = debouncedQuery.toLowerCase().trim();
      list = list.filter((t: Teacher) => 
        (t.name && t.name.toLowerCase().includes(q)) || 
        (t.initial && t.initial.toLowerCase().includes(q))
      );
    }
    
    return [...list].sort((a: Teacher, b: Teacher) => {
      const rankA = getDesignationRank(a.designation);
      const rankB = getDesignationRank(b.designation);
      if (rankA !== rankB) return rankA - rankB;
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [teachers, selectedDept, debouncedQuery]);

  const loading = teachersLoading || deptsLoading;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="flex-1">
        <section className="relative border-b border-border/40 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-primary/5 to-transparent blur-3xl pointer-events-none" />
          <div className="surface-grid absolute inset-0 opacity-40 pointer-events-none" />
          
          <div className="relative mx-auto max-w-6xl px-4 py-20 text-center sm:py-32">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-6 shadow-inner ring-1 ring-primary/20">
                <GraduationCap className="h-6 w-6" />
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl text-foreground">
                Our <span className="text-primary">Faculty</span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground leading-relaxed">
                Meet the brilliant minds and dedicated educators guiding our students across all departments.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : (
            <div className="space-y-12">
              {/* Premium Filters Section */}
              <div className="relative mx-auto max-w-3xl w-full z-10 mb-16 px-4">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent blur-3xl -z-10" />
                <div className="rounded-3xl border border-border/40 bg-background/80 backdrop-blur-2xl p-4 sm:p-6 shadow-2xl shadow-primary/5 ring-1 ring-white/10">
                  <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    
                    {/* Search Input */}
                    <div className="relative w-full md:flex-1 group">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                        <Search className="h-5 w-5 text-primary/50 group-focus-within:text-primary transition-colors" />
                      </div>
                      <Input 
                        placeholder="Search faculty by name or initial..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-14 pl-12 rounded-2xl border-border/50 bg-secondary/20 hover:bg-secondary/40 focus:bg-background focus-visible:ring-2 focus-visible:ring-primary/30 transition-all text-base shadow-inner"
                      />
                    </div>
                    
                    {/* Department Dropdown */}
                    {availableDepts.length > 0 && (
                      <div className="w-full md:w-64 shrink-0">
                        <Select value={selectedDept} onValueChange={setSelectedDept}>
                          <SelectTrigger className="w-full h-14 rounded-2xl border-border/50 bg-secondary/20 hover:bg-secondary/40 focus:bg-background focus:ring-2 focus:ring-primary/30 transition-all text-base">
                            <SelectValue placeholder="All Departments" />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border-border/50 shadow-xl backdrop-blur-xl bg-background/95">
                            <SelectItem value="All" className="rounded-lg cursor-pointer">All Departments</SelectItem>
                            {availableDepts.map((dept) => (
                              <SelectItem key={dept.id} value={dept.id} className="rounded-lg cursor-pointer">
                                {dept.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Faculty Grid */}
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredTeachers.map((teacher: Teacher) => (
                    <div
                      key={teacher.id || teacher.initial}
                      className="animate-in fade-in zoom-in-95 duration-300 group relative flex flex-col rounded-2xl sm:rounded-3xl border border-border/50 bg-card/40 p-4 sm:p-6 backdrop-blur-xl transition-all hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/10 hover:border-primary/30 hover:bg-card/60"
                    >
                      <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                      
                      <div className="relative z-10 flex flex-col items-center text-center">
                        <Avatar className="h-16 w-16 sm:h-24 sm:w-24 border-2 border-primary/20 shadow-lg ring-2 sm:ring-4 ring-background transition-all duration-500 group-hover:border-primary/40 group-hover:scale-105">
                          <AvatarImage 
                            src={teacher.imageUrl || `/api/faculty-image?dept=${encodeURIComponent(teacher.department || "swe")}&name=${encodeURIComponent(teacher.name || "")}`} 
                            alt={teacher.name} 
                            className="object-cover" 
                          />
                          <AvatarFallback className="bg-primary/5 text-lg sm:text-xl font-bold text-primary">
                            {teacher.initial || <User className="h-6 w-6 sm:h-8 sm:w-8" />}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="mt-3 sm:mt-5 space-y-1 sm:space-y-1.5">
                          <h3 className="text-sm sm:text-xl font-bold text-foreground line-clamp-2">
                            {teacher.name || "Unknown"}
                          </h3>
                          {teacher.designation ? (
                            <p className="text-[10px] sm:text-sm font-medium text-primary">
                              {teacher.designation}
                            </p>
                          ) : (
                            <p className="text-[10px] sm:text-sm font-medium text-muted-foreground">
                              Faculty Member
                            </p>
                          )}
                          <p className="inline-flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground pt-0.5 sm:pt-1">
                            <Building2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                            {teacher.department || "General"}
                          </p>
                        </div>
                      </div>

                      <div className="relative z-10 mt-auto pt-4 sm:pt-6 border-t border-border/50 flex flex-col gap-2 sm:gap-3">
                        {teacher.email && (
                          <a 
                            href={`mailto:${teacher.email}`} 
                            className="flex w-full min-w-0 items-center justify-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl bg-secondary/50 px-2 py-2 sm:px-3 sm:py-2.5 text-[10px] sm:text-xs font-medium text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                          >
                            <Mail className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                            <span className="truncate">{teacher.email}</span>
                          </a>
                        )}
                        {teacher.number && (
                          <a 
                            href={`tel:${teacher.number}`} 
                            className="flex w-full min-w-0 items-center justify-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl bg-secondary/50 px-2 py-2 sm:px-3 sm:py-2.5 text-[10px] sm:text-xs font-medium text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                          >
                            <Phone className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                            <span className="truncate">{teacher.number}</span>
                          </a>
                        )}
                        {!teacher.email && !teacher.number && (
                          <div className="flex items-center justify-center py-1 sm:py-2 text-[10px] sm:text-xs italic text-muted-foreground opacity-50">
                            No contact info
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                
                {filteredTeachers.length === 0 && !loading && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="col-span-full flex flex-col items-center justify-center py-20 text-center"
                  >
                    <div className="rounded-full bg-secondary/50 p-6 mb-4">
                      <User className="h-10 w-10 text-muted-foreground/50" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground">No faculty found</h3>
                    <p className="mt-2 text-muted-foreground">
                      No faculty members are currently listed for this department.
                    </p>
                  </motion.div>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
