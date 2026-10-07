import { useState, useRef } from "react";
import { Card, Panel, AdminButton, Field, SelectField } from "./ui";
import { UploadCloud, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCourseMappings, dbWrite, useDepartments } from "@/lib/db";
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
      toast.error(err.message || "Failed to read file.");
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
      toast.error(err.message || "Failed to process data.");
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
      toast.error(err.message || "Failed to delete mapping");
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
        <div className="lg:col-span-1 space-y-6">
          <Card className="flex flex-col items-center justify-center p-8 border-dashed text-center">
            {uploading ? (
                <Loader2 className="h-8 w-8 text-primary mb-3 animate-spin" />
            ) : (
                <UploadCloud className="h-8 w-8 text-primary mb-3" />
            )}
            <h3 className="font-semibold">Import Course Data</h3>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Upload CSV containing Course Code and Course Name. Format: <code className="bg-secondary/50 px-1 py-0.5 rounded">SWE111, Computer Fundamentals</code>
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
          
          <Card>
            <h3 className="font-semibold text-sm mb-3">Manual Entry</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Paste comma-separated values (Course Code, Course Name) directly.
            </p>
            <textarea 
              className="w-full h-32 p-3 text-sm bg-secondary/30 border border-border rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-primary/50" 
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

        <div className="lg:col-span-2">
          <Card className="h-full">
            <div className="flex flex-col gap-4 mb-6">
              <div className="relative flex-1">
                <input 
                  type="text" 
                  placeholder="Search courses..."
                  className="w-full px-4 py-2 text-sm bg-secondary/30 border border-border rounded-lg"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>
            
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Course Code</th>
                    <th className="px-4 py-3 font-medium">Course Name</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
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
                      <tr key={code} className="hover:bg-secondary/20">
                        <td className="px-4 py-3 font-mono font-medium">{code}</td>
                        <td className="px-4 py-3">{name}</td>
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
          </Card>
        </div>
      </div>
    </Panel>
  );
}
