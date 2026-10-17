import { useState, useRef, useEffect } from "react";
import { Card, Panel, AdminButton, Field, SelectField } from "./ui";
import { UploadCloud, Loader2, Trash2, Search, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { useCourseMappings, dbWrite, useDepartments } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { formatDeptName } from "@/lib/departments";
import { findDepartment } from "@/lib/departments";

export function CoursesPanel() {
  const { departments, loading: deptsLoading } = useDepartments();
  const [departmentId, setDepartmentId] = useState<string>(departments[0]?.id || "");
  const { mappings, loading } = useCourseMappings(departmentId);
  const [uploading, setUploading] = useState(false);
  const [csvText, setCsvText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!departmentId && departments.length > 0) {
      setDepartmentId(departments[0].id);
    }
  }, [departments, departmentId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      let text = "";
      
      if (file.name.toLowerCase().endsWith(".xlsx") || file.name.toLowerCase().endsWith(".xls")) {
        const XLSX = await import("xlsx");
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as string[][];
        for (const row of json) {
          if (row.length >= 2) {
             const c = String(row[0]).replace(/"/g, '""');
             const n = String(row[1]).replace(/"/g, '""');
             text += `"${c}","${n}"\n`;
          }
        }
      } else if (file.name.toLowerCase().endsWith(".pdf")) {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
        const data = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data }).promise;
        const items: string[] = [];
        
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          for (const item of content.items) {
            if ('str' in item && (item as any).str.trim()) {
              items.push((item as any).str.trim());
            }
          }
        }
        
        const codeRegex = /^[A-Z]{3}\s?-?\s?\d{3}$/i;
        for (let i = 0; i < items.length; i++) {
          if (codeRegex.test(items[i])) {
            const code = items[i].replace(/[\s-]/g, "").toUpperCase();
            let name = items[i+1] || "";
            if (/^[\d.]+$/.test(name) && items[i+2]) name = items[i+2]; // skip credits if they come first
            if (name && !codeRegex.test(name)) text += `${code},${name}\n`;
          }
        }
        if (!text) {
          toast.warning("Could not auto-detect course codes in PDF. Pasting raw text.");
          text = items.join(" ");
        }
      } else {
        text = await file.text();
      }

      setCsvText(text);
      if (text.includes(",")) {
        processCsv(text);
      }
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to read file. Please verify the format."));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const processCsv = async (text: string) => {
    if (!departmentId) {
      toast.error("Please select a department first.");
      return;
    }

    try {
      const lines = text.split("\n");
      const newMappings: Record<string, string> = { ...mappings };
      let count = 0;

      const parseCsvLine = (line: string) => {
        const result = [];
        let current = "";
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"' && line[i+1] === '"') {
            current += '"';
            i++;
          } else if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current);
            current = "";
          } else {
            current += char;
          }
        }
        result.push(current);
        return result;
      };

      for (const line of lines) {
        const parts = parseCsvLine(line.trim());
        if (parts.length < 2) continue;
        
        const codesStr = parts[0].trim().toUpperCase();
        const nameStr = parts[1].trim();
        if (!codesStr || codesStr === "COURSE CODE") continue;

        // Split by / or , to handle "SE 111 / SE 112"
        const codes = codesStr.split(/[\/\,]/);
        const names = nameStr.split(/[\/\,]/);

        for (let i = 0; i < codes.length; i++) {
          const rawCode = codes[i].trim();
          if (!rawCode) continue;

          const nameToUse = (names[i] || names[0] || nameStr).trim();
          
          const stripped = rawCode.replace(/[\s-]/g, "");
          const withHyphen = rawCode.replace(/\s+/g, "-");
          const withSpace = rawCode.replace(/-/g, " ");

          if (stripped) {
             newMappings[rawCode] = nameToUse;
             newMappings[stripped] = nameToUse;
             newMappings[withHyphen] = nameToUse;
             newMappings[withSpace] = nameToUse;
             
             // Handle format like SWE121 -> SWE-121
             const match = stripped.match(/^([A-Z]+)(\d+)$/);
             if (match) {
                 newMappings[`${match[1]}-${match[2]}`] = nameToUse;
                 newMappings[`${match[1]} ${match[2]}`] = nameToUse;
             }
             count++;
          }
        }
      }

      if (count > 0) {
        await dbWrite.saveCourseMappings(departmentId, newMappings);
        toast.success(`Imported mappings successfully.`);
        setCsvText("");
      } else {
        toast.error("No valid mappings found. Format should be: CourseCode, CourseName");
      }
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to process course mappings."));
    }
  };

  const handleDelete = async (code: string) => {
    if (!confirm(`Are you sure you want to delete the mapping for ${code}?`)) return;
    try {
      const newMappings = { ...mappings };
      delete newMappings[code];
      await dbWrite.saveCourseMappings(departmentId, newMappings);
      toast.success(`Deleted mapping for ${code}`);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to delete mapping. Please try again."));
    }
  };

  const filteredMappings = Object.entries(mappings).filter(([code, name]) => 
    code.toLowerCase().includes(search.toLowerCase()) || 
    name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Panel
      title="Course Mappings"
      description="Map course codes to full course names for better display across the site."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main List & Management: Order 1 on mobile, Order 2 on Desktop */}
        <div className="order-1 lg:order-2 lg:col-span-2">
          <Card className="h-full">
            <div className="flex flex-col gap-3.5 mb-5">
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    placeholder="Search course code or name..."
                    className="w-full pl-9 pr-4 py-2 text-sm bg-secondary/30 border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="py-2 px-3 text-sm bg-secondary/30 border border-border rounded-xl text-foreground font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={departmentId}
                  onChange={e => setDepartmentId(e.target.value)}
                >
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{formatDeptName(d)}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground px-1 bg-secondary/20 p-2.5 rounded-xl border border-border/50">
                <span className="truncate">
                  Department: <strong className="text-foreground">{formatDeptName(departments.find(d => d.id === departmentId) || { id: departmentId, name: departmentId, shortName: departmentId })}</strong>
                </span>
                <span className="shrink-0 font-medium">
                  {filteredMappings.length} courses mapped
                </span>
              </div>
            </div>
            
            {/* Mobile Card View (sm:hidden) */}
            <div className="space-y-2.5 sm:hidden">
              {loading || deptsLoading ? (
                <div className="py-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">Loading course mappings...</span>
                </div>
              ) : filteredMappings.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground text-sm border border-dashed border-border rounded-xl p-4">
                  No mappings found for this department.
                </div>
              ) : (
                filteredMappings.map(([code, name]) => (
                  <div 
                    key={code} 
                    className="p-3.5 rounded-xl border border-border/80 bg-card flex items-center justify-between gap-3 shadow-xs hover:border-border transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary font-mono font-bold text-xs mb-1">
                        {code}
                      </div>
                      <h4 className="text-sm font-semibold text-foreground leading-snug break-words">
                        {name}
                      </h4>
                    </div>
                    <button 
                      className="text-destructive hover:bg-destructive/10 p-2 rounded-xl transition-colors shrink-0 h-9 w-9 flex items-center justify-center active:scale-95 border border-transparent hover:border-destructive/20"
                      onClick={() => handleDelete(code)}
                      title="Delete Course Mapping"
                      aria-label={`Delete ${code}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View (hidden sm:block) */}
            <div className="hidden sm:block rounded-xl border border-border overflow-hidden bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[500px]">
                  <thead className="bg-secondary/50">
                    <tr>
                      <th className="px-4 py-3 font-medium w-36">Course Code</th>
                      <th className="px-4 py-3 font-medium">Course Name</th>
                      <th className="px-4 py-3 font-medium text-right w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {loading || deptsLoading ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">
                          Loading...
                        </td>
                      </tr>
                    ) : filteredMappings.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">
                          No mappings found for this department.
                        </td>
                      </tr>
                    ) : (
                      filteredMappings.map(([code, name]) => (
                        <tr key={code} className="hover:bg-secondary/20 transition-colors">
                          <td className="px-4 py-3 font-mono font-bold text-foreground">{code}</td>
                          <td className="px-4 py-3 text-foreground">{name}</td>
                          <td className="px-4 py-3 text-right">
                            <button 
                              className="text-destructive hover:bg-destructive/10 p-2 rounded-lg transition-colors"
                              onClick={() => handleDelete(code)}
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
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

        {/* Import & Manual Tools: Order 2 on mobile, Order 1 on Desktop */}
        <div className="order-2 lg:order-1 lg:col-span-1 space-y-6">
          <Card className="flex flex-col items-center justify-center p-5 sm:p-8 border-dashed text-center">
            {uploading ? (
                <Loader2 className="h-8 w-8 text-primary mb-3 animate-spin" />
            ) : (
                <UploadCloud className="h-8 w-8 text-primary mb-3" />
            )}
            <h3 className="font-semibold text-foreground">Import Course Data</h3>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Upload CSV containing Course Code and Course Name. Format: <code className="bg-secondary/50 px-1 py-0.5 rounded text-foreground">SWE111, Computer Fundamentals</code>
            </p>
            <input 
              type="file" 
              accept=".csv,.txt,.xlsx,.xls,.pdf" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleUpload}
            />
            <div className="w-full space-y-3 text-left">
              <SelectField 
                label="Target Department" 
                value={departmentId} 
                onChange={setDepartmentId} 
                options={departments.map(d => ({ label: formatDeptName(d), value: d.id }))} 
              />
              <AdminButton 
                className="w-full justify-center" 
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || !departmentId}
              >
                Select CSV File
              </AdminButton>
            </div>
          </Card>
          
          <Card className="p-4 sm:p-5">
            <h3 className="font-semibold text-sm mb-2 text-foreground">Manual Entry</h3>
            <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
              Paste comma-separated values (Course Code, Course Name) directly.
            </p>
            <textarea 
              className="w-full h-32 p-3 text-sm bg-secondary/30 border border-border rounded-xl mb-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground" 
              placeholder="SWE111, Computer Fundamentals&#10;SWE112, Programming Language 1"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
            />
            <AdminButton 
              className="w-full justify-center"
              onClick={() => processCsv(csvText)}
              disabled={!csvText.trim() || !departmentId}
            >
              Import Data
            </AdminButton>
          </Card>
        </div>
      </div>
    </Panel>
  );
}
