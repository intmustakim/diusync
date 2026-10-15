import { useRef, useState } from "react";
import { Card, Panel, AdminButton, Field, SelectField } from "./ui";
import { UploadCloud, Search, Loader2, Plus, Trash2, Mail, Phone, Link2 } from "lucide-react";
import { toast } from "sonner";
import { useTeachers, dbWrite, useDepartments } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { formatDeptName } from "@/lib/departments";
import { findDepartment } from "@/lib/departments";
import type { Teacher } from "@/lib/types";
import type { AdminRole } from "@/lib/auth";

const emptyDraft = {
  initials: "",
  name: "",
  designation: "",
  email: "",
  phone: "",
  personalWebsite: "",
};

export function FacultyPanel({ role }: { role: AdminRole }) {
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const { teachers, loading } = useTeachers();
  const { departments: allDepartments } = useDepartments();
  const departments = allDepartments.filter(d => role.fullControl || role.departments?.includes(d.id));
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [uploadDept, setUploadDept] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFaculties, setSelectedFaculties] = useState<Set<string>>(new Set());

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFac, setEditingFac] = useState<any>(null);
  const [formData, setFormData] = useState({ name: "", initial: "", email: "", department: "", number: "", designation: "" });

  const filtered = teachers.filter(t => {
    const matchesSearch = t.name?.toLowerCase().includes(search.toLowerCase()) || 
                          t.initial?.toLowerCase().includes(search.toLowerCase());
    const matchesDept = filterDept ? t.department === filterDept : true;
    return matchesSearch && matchesDept;
  });
  
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      
      const res = await fetch("/api/process-faculty", {
        method: "POST",
        body: formData,
      });
      
      if (!res.ok) throw new Error("Upload failed");
      
      const { teachers: parsedTeachers } = await res.json();
      if (!parsedTeachers || parsedTeachers.length === 0) {
          throw new Error("No valid faculty data found in file");
      }
      
      const enrichedTeachers = parsedTeachers.map((t: any) => ({
        ...t,
        department: uploadDept || t.department || ""
      }));
      
      await dbWrite.saveTeachers(enrichedTeachers);
      toast.success(`Imported ${enrichedTeachers.length} faculty profiles successfully.`);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to import faculty profiles."));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openAddModal = () => {
    setEditingFac(null);
    setFormData({ name: "", initial: "", email: "", department: "", number: "", designation: "" });
    setModalOpen(true);
  };

  const openEditModal = (fac: any) => {
    setEditingFac(fac);
    setFormData({ name: fac.name || "", initial: fac.initial || "", email: fac.email || "", department: fac.department || "", number: fac.number || "", designation: fac.designation || "" });
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      if (!formData.name || !formData.initial) {
        toast.error("Name and Initial are required");
        return;
      }
      const newTeacher = { ...editingFac, ...formData, id: editingFac?.id || Date.now().toString() };
      const updatedList = editingFac 
        ? teachers.map(t => t.id === editingFac.id ? newTeacher : t)
        : [...teachers, newTeacher];
      await dbWrite.saveTeachers(updatedList);
      toast.success("Saved successfully");
      setModalOpen(false);
    } catch (err: any) {
      toast.error("Failed to save");
    }
  };

  const handleSyncDesignations = async () => {
    setSyncing(true);
    let updatedCount = 0;
    try {
      let updatedTeachers = [...teachers];
      for (const dept of departments) {
        // Only fetch if we have teachers in this department that are missing designation
        const needsSync = updatedTeachers.some(t => t.department === dept.id && !t.designation);
        if (!needsSync) continue;

        toast.info(`Fetching designations for ${formatDeptName(dept)}...`);
        const res = await fetch(`/api/scrape-designations?dept=${dept.id}`);
        if (!res.ok) continue;

        const { faculties } = await res.json();
        
        updatedTeachers = updatedTeachers.map(t => {
          if (t.department === dept.id && !t.designation) {
            // normalize DB teacher name
            let cleaned = (t.name || "").toLowerCase();
            const prefixes = ["mr.", "ms.", "dr.", "prof.", "professor", "md.", "mr ", "ms ", "dr ", "prof ", "md "];
            let removed = true;
            while (removed) {
                removed = false;
                for (const prefix of prefixes) {
                  if (cleaned.startsWith(prefix)) {
                    cleaned = cleaned.substring(prefix.length).trim();
                    removed = true;
                  }
                }
            }
            const normalizedTargetName = cleaned.replace(/[^a-z0-9]/g, "");

            // find match
            const match = faculties.find((f: any) => 
              f.normalizedName.includes(normalizedTargetName) || 
              normalizedTargetName.includes(f.normalizedName)
            );

            if (match) {
              updatedCount++;
              return { ...t, designation: match.designation };
            }
          }
          return t;
        });
      }

      if (updatedCount > 0) {
        await dbWrite.saveTeachers(updatedTeachers);
        toast.success(`Synced and added designations for ${updatedCount} faculties.`);
      } else {
        toast.info("No missing designations could be found on the website.");
      }
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to sync designations."));
    } finally {
      setSyncing(false);
    }
  };

  const handleSelect = (id: string) => {
    const next = new Set(selectedFaculties);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedFaculties(next);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedFaculties(new Set(filtered.map(f => f.id)));
    } else {
      setSelectedFaculties(new Set());
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedFaculties.size === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedFaculties.size} faculties?`)) return;
    
    try {
      const idsToDelete = Array.from(selectedFaculties);
      await dbWrite.deleteTeachers(idsToDelete);
      setSelectedFaculties(new Set());
      toast.success(`Deleted ${selectedFaculties.size} faculties`);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to delete faculties. Please try again."));
    }
  };

  const handleDeleteIndividual = async (id: string) => {
    if (!confirm(`Are you sure you want to delete this faculty?`)) return;
    try {
      await dbWrite.deleteTeachers([id]);
      toast.success(`Deleted faculty successfully.`);
      const next = new Set(selectedFaculties);
      next.delete(id);
      setSelectedFaculties(next);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to delete faculty. Please try again."));
    }
  };

  const handleExportCSV = () => {
    const headers = ["Name", "Initial", "Department", "Designation", "Email", "Phone"];
    const rows = filtered.map(t => [
      `"${t.name || ""}"`, 
      `"${t.initial || ""}"`, 
      `"${t.department || ""}"`, 
      `"${t.designation || ""}"`, 
      `"${t.email || ""}"`, 
      `"${t.number || ""}"`
    ]);
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "faculty_list.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Panel
      title="Faculty Information"
      description="Manage faculty profiles, aliases, and automated schedules. Import from Excel/PDF."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Faculty Management: Order 1 on mobile, Order 2 on Desktop */}
        <div className="order-1 lg:order-2 lg:col-span-2">
          <Card className="h-full">
            <div className="flex flex-col gap-3.5 mb-5">
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    placeholder="Search faculty name or initial..."
                    className="w-full pl-9 pr-4 py-2 text-sm bg-secondary/30 border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="py-2 px-3 text-sm bg-secondary/30 border border-border rounded-xl text-foreground font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={filterDept}
                  onChange={e => setFilterDept(e.target.value)}
                >
                  <option value="">All Departments ({departments.length})</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{formatDeptName(d)}</option>
                  ))}
                </select>
              </div>
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-secondary/20 p-3 rounded-xl border border-border/70">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  <AdminButton onClick={openAddModal} className="justify-center">
                    <Plus className="h-4 w-4" /> Add Manual
                  </AdminButton>
                  <AdminButton variant="secondary" onClick={handleExportCSV} className="justify-center">
                    Export CSV
                  </AdminButton>
                  <AdminButton variant="secondary" onClick={handleSyncDesignations} disabled={syncing} className="col-span-2 sm:col-span-1 justify-center text-xs sm:text-sm">
                    {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin inline mr-1" /> : null}
                    Sync Missing Designations
                  </AdminButton>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
                  <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5"
                      checked={filtered.length > 0 && selectedFaculties.size === filtered.length}
                      onChange={handleSelectAll}
                    />
                    <span>Select All ({filtered.length})</span>
                  </label>

                  {selectedFaculties.size > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-primary font-bold">{selectedFaculties.size} selected</span>
                      <AdminButton variant="danger" onClick={handleDeleteSelected} className="text-xs py-1 px-2.5">
                        Delete
                      </AdminButton>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Mobile Card List (sm:hidden) */}
            <div className="space-y-3 sm:hidden">
              {loading ? (
                <div className="py-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">Loading faculty list...</span>
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground text-sm border border-dashed border-border rounded-xl">
                  No faculty found matching criteria.
                </div>
              ) : (
                filtered.map(fac => (
                  <div 
                    key={fac.id} 
                    className={`p-3.5 rounded-xl border transition-all ${
                      selectedFaculties.has(fac.id) 
                        ? 'bg-primary/5 border-primary/40' 
                        : 'bg-card border-border/80 hover:border-border'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <input 
                          type="checkbox" 
                          className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary shrink-0"
                          checked={selectedFaculties.has(fac.id)}
                          onChange={() => handleSelect(fac.id)}
                        />
                        <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center font-mono font-bold text-xs text-primary shrink-0">
                          {fac.initial || "—"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-sm text-foreground leading-snug">{fac.name}</h4>
                          {fac.designation && (
                            <p className="text-xs text-muted-foreground font-medium mt-0.5">{fac.designation}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground shrink-0 border border-border/50">
                        {fac.department}
                      </span>
                    </div>

                    {(fac.email || fac.number) && (
                      <div className="mt-2.5 pt-2 border-t border-border/50 space-y-1 text-xs text-muted-foreground">
                        {fac.email && (
                          <a href={`mailto:${fac.email}`} className="flex items-center gap-1.5 hover:text-foreground transition-colors truncate">
                            <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span className="truncate">{fac.email}</span>
                          </a>
                        )}
                        {fac.number && (
                          <a href={`tel:${fac.number}`} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                            <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{fac.number}</span>
                          </a>
                        )}
                      </div>
                    )}

                    <div className="mt-3 pt-2 border-t border-border/40 grid grid-cols-2 gap-2">
                      <AdminButton 
                        variant="secondary" 
                        className="py-1.5 text-xs justify-center" 
                        onClick={() => openEditModal(fac)}
                      >
                        Edit
                      </AdminButton>
                      <AdminButton 
                        variant="danger" 
                        className="py-1.5 text-xs justify-center" 
                        onClick={() => handleDeleteIndividual(fac.id)}
                      >
                        Remove
                      </AdminButton>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View (hidden sm:block) */}
            <div className="hidden sm:block rounded-xl border border-border overflow-hidden bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[620px]">
                  <thead className="bg-secondary/50">
                    <tr>
                      <th className="px-4 py-3 font-medium w-12">
                        <input 
                          type="checkbox" 
                          className="rounded border-border text-primary focus:ring-primary"
                          checked={filtered.length > 0 && selectedFaculties.size === filtered.length}
                          onChange={handleSelectAll}
                        />
                      </th>
                      <th className="px-4 py-3 font-medium">Name & Details</th>
                      <th className="px-4 py-3 font-medium">Initial</th>
                      <th className="px-4 py-3 font-medium">Dept</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {loading ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                          Loading...
                        </td>
                      </tr>
                    ) : filtered.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                          No faculty found.
                        </td>
                      </tr>
                    ) : (
                      filtered.map(fac => (
                        <tr key={fac.id} className={`hover:bg-secondary/20 transition-colors ${selectedFaculties.has(fac.id) ? 'bg-primary/5' : ''}`}>
                          <td className="px-4 py-3">
                            <input 
                              type="checkbox" 
                              className="rounded border-border text-primary focus:ring-primary"
                              checked={selectedFaculties.has(fac.id)}
                              onChange={() => handleSelect(fac.id)}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-foreground">{fac.name} {fac.designation && <span className="text-muted-foreground font-normal text-xs ml-1">({fac.designation})</span>}</div>
                            <div className="text-xs text-muted-foreground">{fac.email} {fac.number && `• ${fac.number}`}</div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">{fac.initial}</td>
                          <td className="px-4 py-3 text-xs uppercase font-medium">{fac.department}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-1.5 whitespace-nowrap">
                              <AdminButton variant="secondary" className="px-2.5 py-1 text-xs" onClick={() => openEditModal(fac)}>Edit</AdminButton>
                              <AdminButton variant="danger" className="px-2.5 py-1 text-xs" onClick={() => handleDeleteIndividual(fac.id)}>Remove</AdminButton>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </div>

        {/* Import & Tools: Order 2 on mobile, Order 1 on Desktop */}
        <div className="order-2 lg:order-1 lg:col-span-1 space-y-6">
          <Card className="flex flex-col items-center justify-center p-5 sm:p-8 border-dashed text-center">
            {uploading ? (
                <Loader2 className="h-8 w-8 text-primary mb-3 animate-spin" />
            ) : (
                <UploadCloud className="h-8 w-8 text-primary mb-3" />
            )}
            <h3 className="font-semibold text-foreground">Import Faculty Data</h3>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Upload XLSX or CSV containing faculty names and initials.
            </p>
            <input 
              type="file" 
              accept=".xlsx,.xls,.csv" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleUpload}
            />
            <div className="w-full space-y-3 text-left">
              <SelectField 
                label="Department" 
                value={uploadDept} 
                onChange={setUploadDept} 
                options={departments.map(d => ({ label: formatDeptName(d), value: d.id }))} 
              />
              <AdminButton 
                className="w-full justify-center" 
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                Select File
              </AdminButton>
            </div>
          </Card>
          
          <Card className="p-4 sm:p-5">
            <h3 className="font-semibold text-sm mb-2 text-foreground">Identity Resolution</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              When a routine refers to initials, the system maps them automatically to the full name you upload here.
            </p>
          </Card>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4">
          <Card className="w-full max-w-md max-h-[90vh] overflow-y-auto space-y-4 p-4 sm:p-6 shadow-2xl border-border bg-card">
            <h2 className="text-lg font-bold text-foreground">{editingFac ? "Edit Faculty" : "Add Faculty"}</h2>
            <div className="space-y-3">
              <Field label="Name" value={formData.name} onChange={v => setFormData({...formData, name: v})} />
              <Field label="Initial" value={formData.initial} onChange={v => setFormData({...formData, initial: v})} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Designation" value={formData.designation} onChange={v => setFormData({...formData, designation: v})} />
                <SelectField 
                  label="Department" 
                  value={formData.department} 
                  onChange={v => setFormData({...formData, department: v})} 
                  options={departments.map(d => ({ label: formatDeptName(d), value: d.id }))} 
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Email" value={formData.email} onChange={v => setFormData({...formData, email: v})} />
                <Field label="Phone Number" value={formData.number} onChange={v => setFormData({...formData, number: v})} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
              <AdminButton variant="ghost" onClick={() => setModalOpen(false)}>Cancel</AdminButton>
              <AdminButton onClick={handleSave}>Save</AdminButton>
            </div>
          </Card>
        </div>
      )}
    </Panel>
  );
}
