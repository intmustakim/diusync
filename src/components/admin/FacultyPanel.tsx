import { useRef, useState } from "react";
import { Card, Panel, AdminButton, Field, SelectField } from "./ui";
import { UploadCloud, Search, Loader2, Plus, Trash2, Mail, Phone, Link2 } from "lucide-react";
import { toast } from "sonner";
import { useTeachers, dbWrite, useDepartments } from "@/lib/db";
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
      toast.error(err.message || "Something went wrong.");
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
      toast.error(err.message || "Failed to sync designations");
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
      toast.error(err.message || "Failed to delete faculties");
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
      toast.error(err.message || "Failed to delete faculty");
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
        <div className="lg:col-span-1 space-y-6">
          <Card className="flex flex-col items-center justify-center p-8 border-dashed text-center">
            {uploading ? (
                <Loader2 className="h-8 w-8 text-primary mb-3 animate-spin" />
            ) : (
                <UploadCloud className="h-8 w-8 text-primary mb-3" />
            )}
            <h3 className="font-semibold">Import Faculty Data</h3>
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
          
          <Card>
            <h3 className="font-semibold text-sm mb-3">Identity Resolution</h3>
            <p className="text-xs text-muted-foreground mb-4">
              When a routine refers to initials, the system maps them automatically to the full name you upload here.
            </p>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full">
            <div className="flex flex-col gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    placeholder="Search faculty..."
                    className="w-full pl-9 pr-4 py-2 text-sm bg-secondary/30 border border-border rounded-lg"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="py-2 px-3 text-sm bg-secondary/30 border border-border rounded-lg"
                  value={filterDept}
                  onChange={e => setFilterDept(e.target.value)}
                >
                  <option value="">All Departments</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{formatDeptName(d)}</option>
                  ))}
                </select>
              </div>
              
              <div className="flex flex-wrap items-center justify-between gap-3 bg-secondary/20 p-3 rounded-lg border border-border">
                <div className="flex flex-wrap items-center gap-2">
                  <AdminButton onClick={openAddModal}>Add Manual</AdminButton>
                  <AdminButton variant="secondary" onClick={handleExportCSV}>
                    Export CSV
                  </AdminButton>
                  <AdminButton variant="secondary" onClick={handleSyncDesignations} disabled={syncing}>
                    {syncing ? <Loader2 className="h-4 w-4 animate-spin inline mr-1" /> : null}
                    Sync Missing Designations
                  </AdminButton>
                </div>
                {selectedFaculties.size > 0 && (
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground font-medium">{selectedFaculties.size} selected</span>
                    <AdminButton variant="danger" onClick={handleDeleteSelected}>
                      Delete Selected
                    </AdminButton>
                  </div>
                )}
              </div>
            </div>
            
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-left text-sm">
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
                      <tr key={fac.id} className={`hover:bg-secondary/20 ${selectedFaculties.has(fac.id) ? 'bg-primary/5' : ''}`}>
                        <td className="px-4 py-3">
                          <input 
                            type="checkbox" 
                            className="rounded border-border text-primary focus:ring-primary"
                            checked={selectedFaculties.has(fac.id)}
                            onChange={() => handleSelect(fac.id)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{fac.name} {fac.designation && <span className="text-muted-foreground font-normal text-xs ml-1">({fac.designation})</span>}</div>
                          <div className="text-xs text-muted-foreground">{fac.email} {fac.number && `• ${fac.number}`}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{fac.initial}</td>
                        <td className="px-4 py-3">{fac.department}</td>
                        <td className="px-4 py-3 text-right flex justify-end gap-2">
                          <AdminButton variant="secondary" className="px-3" onClick={() => openEditModal(fac)}>Edit</AdminButton>
                          <AdminButton variant="danger" className="px-3" onClick={() => handleDeleteIndividual(fac.id)}>Remove</AdminButton>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md space-y-4">
            <h2 className="text-lg font-bold">{editingFac ? "Edit Faculty" : "Add Faculty"}</h2>
            <div className="space-y-3">
              <Field label="Name" value={formData.name} onChange={v => setFormData({...formData, name: v})} />
              <Field label="Initial" value={formData.initial} onChange={v => setFormData({...formData, initial: v})} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Designation" value={formData.designation} onChange={v => setFormData({...formData, designation: v})} />
                <SelectField 
                  label="Department" 
                  value={formData.department} 
                  onChange={v => setFormData({...formData, department: v})} 
                  options={departments.map(d => ({ label: formatDeptName(d), value: d.id }))} 
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Email" value={formData.email} onChange={v => setFormData({...formData, email: v})} />
                <Field label="Phone Number" value={formData.number} onChange={v => setFormData({...formData, number: v})} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <AdminButton variant="ghost" onClick={() => setModalOpen(false)}>Cancel</AdminButton>
              <AdminButton onClick={handleSave}>Save</AdminButton>
            </div>
          </Card>
        </div>
      )}
    </Panel>
  );
}
