import { useState } from "react";
import { Card, Panel, AdminButton, Field } from "./ui";
import { CheckCircle2, Code2, AlertTriangle, FileJson, FolderTree, FileCode2 } from "lucide-react";

export function ParserLibraryPanel() {
  const [profiles, setProfiles] = useState([
    {
      parserId: "SWE_ROUTINE_V4",
      department: "SWE",
      documentType: "excel",
      version: 4,
      layoutType: "multi_table",
      status: "active",
      confidence: 99.9,
      path: "parser_engine/departments/swe/parser.py",
      schema: { row_offset: 2, columns: ["day", "time", "room", "course", "faculty"] }
    },
    {
      parserId: "CSE_ROUTINE_V4.1",
      department: "CSE",
      documentType: "pdf",
      version: 4.1,
      layoutType: "grid",
      status: "active",
      confidence: 100.0,
      path: "parser_engine/departments/cse/parser.py",
      schema: { boundary_boxes: true, fallback: "ocr", columns: ["class", "teacher"] }
    },
    {
      parserId: "EEE_ROUTINE_V2",
      department: "EEE",
      documentType: "pdf",
      version: 2,
      layoutType: "grid",
      status: "active",
      confidence: 95.8,
      path: "parser_engine/departments/eee/parser.py",
      schema: { boundary_boxes: true, merged_cells: "newline_split" }
    },
    {
      parserId: "FNB_ROUTINE_V1",
      department: "FNB",
      documentType: "excel",
      version: 1,
      layoutType: "grid",
      status: "active",
      confidence: 99.0,
      path: "parser_engine/departments/fnb/parser.py",
      schema: { row_offset: 3, merged_cells: "expand", columns: ["day", "time", "room", "course", "faculty", "batch"] }
    },
    {
      parserId: "THM_ROUTINE_V2",
      department: "THM",
      documentType: "pdf",
      version: 2,
      layoutType: "grid",
      status: "active",
      confidence: 96.5,
      path: "parser_engine/departments/thm/parser.py",
      schema: { boundary_boxes: false, text_extract: true, merged_cells: "newline_split" }
    }
  ]);
  
  const [viewSchema, setViewSchema] = useState<any>(null);
  const [createProfile, setCreateProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");

  return (
    <Panel
      title="Parser Library"
      description="Manage and create deterministic extraction profiles for different document formats and departments. No AI dependency."
    >
      <Card className="mb-6">
        <div className="flex items-start gap-3">
          <FolderTree className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="w-full">
            <h3 className="font-semibold mb-2">Engine File Map</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Visual mapping of how document schemas route to specific deterministic parsers.
            </p>
            <div className="bg-secondary/20 p-4 rounded-xl border border-border font-mono text-sm overflow-x-auto">
              <div className="flex items-center gap-2 text-primary font-semibold">
                <FolderTree className="h-4 w-4" /> parser_engine/
              </div>
              <div className="ml-4 mt-2 border-l-2 border-border/50 pl-4 space-y-3">
                <div className="flex items-center gap-2 text-foreground font-medium">
                  <FolderTree className="h-4 w-4 text-muted-foreground" /> departments/
                </div>
                
                {profiles.map((profile) => {
                   const dept = profile.department.toLowerCase();
                   return (
                     <div key={dept} className="ml-4 relative">
                       <div className="absolute -left-4 top-[10px] w-3 border-t-2 border-border/50"></div>
                       <div className="flex items-center gap-2 text-foreground">
                         <FolderTree className="h-4 w-4 text-muted-foreground" /> {dept}/
                       </div>
                       <div className="ml-4 mt-2 relative">
                          <div className="absolute -left-4 top-[10px] w-3 border-t-2 border-border/50"></div>
                          <div className="flex items-center gap-2 text-primary/80">
                            <FileCode2 className="h-4 w-4" /> parser.py
                            <span className="ml-2 text-xs bg-primary/10 px-1.5 py-0.5 rounded-md border border-primary/20 text-primary">
                              {profile.parserId}
                            </span>
                          </div>
                       </div>
                     </div>
                   );
                })}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Active Profiles</h2>
          <AdminButton onClick={() => setCreateProfile(true)}>Create New Profile</AdminButton>
        </div>
        
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {profiles.map((profile) => (
            <div key={profile.parserId} className="rounded-xl border border-border p-4 bg-card">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-semibold">{profile.parserId}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {profile.department} · {profile.documentType.toUpperCase()}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">
                  <CheckCircle2 className="h-3 w-3" />
                  Active
                </span>
              </div>
              
              <div className="space-y-2 mt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Version</span>
                  <span className="font-medium">v{profile.version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Layout Type</span>
                  <span className="font-medium">{profile.layoutType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Avg Confidence</span>
                  <span className="font-medium">{profile.confidence}%</span>
                </div>
                <div className="flex justify-between items-center gap-4">
                  <span className="text-muted-foreground whitespace-nowrap">File Path</span>
                  <span className="font-mono text-[10px] text-right truncate bg-secondary/50 px-1.5 py-0.5 rounded text-muted-foreground" title={profile.path}>
                    {profile.path}
                  </span>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-border flex gap-2">
                <AdminButton variant="secondary" className="flex-1 w-full justify-center" onClick={() => setViewSchema(profile)}>
                  <Code2 className="h-4 w-4 mr-2" /> View Schema
                </AdminButton>
              </div>
            </div>
          ))}
        </div>
      </Card>
      
      <Card className="mt-6 border-warning/50 bg-warning/5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-warning">Auto-Generation Rules</h3>
            <p className="text-sm text-muted-foreground mt-1">
              If a document structure matches none of the active profiles and falls below 50% compatibility, the Universal Document Engine will automatically generate a new profile schema based on structural fingerprinting. It will appear here for manual verification.
            </p>
          </div>
        </div>
      </Card>
      
      {viewSchema && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg space-y-4 max-h-[80vh] overflow-y-auto">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <FileJson className="h-5 w-5 text-primary" />
              {viewSchema.parserId} Schema
            </h2>
            <pre className="bg-secondary/30 p-4 rounded-lg text-xs font-mono overflow-x-auto">
              {JSON.stringify(viewSchema.schema, null, 2)}
            </pre>
            <div className="flex justify-end pt-2">
              <AdminButton onClick={() => setViewSchema(null)}>Close</AdminButton>
            </div>
          </Card>
        </div>
      )}
      
      {createProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md space-y-4">
            <h2 className="text-lg font-bold">Create New Profile</h2>
            <p className="text-sm text-muted-foreground">Define structural extraction constraints for a new routine format.</p>
            <Field 
              label="Profile Name" 
              value={newProfileName} 
              onChange={setNewProfileName} 
              placeholder="e.g. BBA_ROUTINE_V1"
            />
            <div className="p-3 bg-secondary/20 border border-border rounded-lg text-xs text-muted-foreground">
              To complete setup, please upload a sample document in the Documents panel, which will auto-generate the grid schema matching this profile.
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <AdminButton variant="ghost" onClick={() => setCreateProfile(false)}>Cancel</AdminButton>
              <AdminButton onClick={() => { 
                if (newProfileName.trim()) {
                  setProfiles(prev => [...prev, {
                    parserId: newProfileName,
                    department: "NEW",
                    documentType: "excel",
                    version: 1,
                    layoutType: "grid",
                    status: "active",
                    confidence: 0,
                    path: "parser_engine/departments/NEW/parser.py",
                    schema: { row_offset: 2, columns: [] } as any
                  }]);
                }
                setCreateProfile(false); 
                setNewProfileName(""); 
              }}>Create</AdminButton>
            </div>
          </Card>
        </div>
      )}
    </Panel>
  );
}
