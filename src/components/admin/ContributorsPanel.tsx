import { useState } from "react";
import { Card, Panel, AdminButton, Field } from "./ui";
import { toast } from "sonner";
import { useContributors, dbWrite } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { Code, Briefcase, UserX, Edit2, Loader2, Eye, EyeOff } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";

export function ContributorsPanel() {
  const { contributors, loading } = useContributors();
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    role: "",
    description: "",
    imageUrl: "",
    githubUrl: "",
    linkedinUrl: "",
    portfolioUrl: "",
    isLead: false,
    isAdvisor: false,
    active: true,
    designation: "",
    department: "",
    batch: "",
  });

  const openModal = (contributor?: typeof formData) => {
    if (contributor) {
      setFormData(contributor);
    } else {
      setFormData({ id: "", name: "", role: "", description: "", imageUrl: "", githubUrl: "", linkedinUrl: "", portfolioUrl: "", isLead: false, isAdvisor: false, active: true, designation: "", department: "", batch: "" });
    }
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const formDataObj = new FormData();
    formDataObj.append("image", file);

    try {
      const res = await fetch("https://api.imgbb.com/1/upload?key=d16f9e2279ed67d44e6531987b56a995", {
        method: "POST",
        body: formDataObj,
      });
      const data = await res.json();
      if (data.success) {
        setFormData(prev => ({ ...prev, imageUrl: data.data.url }));
        toast.success("Image uploaded successfully");
      } else {
        toast.error("Failed to upload image. Please try another file.");
      }
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Error uploading image. Please check your connection."));
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    const name = formData.name || "";
    const role = formData.role || "";
    if (!name.trim() || !role.trim()) {
      toast.error("Name and role are required");
      return;
    }
    
    setSaving(true);
    try {
      await dbWrite.saveContributor(formData);
      toast.success("Contributor saved successfully");
      setModalOpen(false);
      setFormData({ id: "", name: "", role: "", description: "", imageUrl: "", githubUrl: "", linkedinUrl: "", portfolioUrl: "", isLead: false, isAdvisor: false, active: true, designation: "", department: "", batch: "" });
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to save contributor. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name}?`)) return;
    try {
      await dbWrite.deleteContributor(id);
      toast.success("Contributor removed");
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to remove contributor. Please try again."));
    }
  };

  const renderContributorCard = (contributor: any) => (
    <Card key={contributor.id} className={`flex flex-col ${contributor.active === false ? 'opacity-50 grayscale' : ''}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full overflow-hidden bg-secondary border">
            {contributor.imageUrl ? (
              <img src={contributor.imageUrl} alt={contributor.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-bold text-muted-foreground bg-primary/10 text-lg uppercase">
                {(contributor.name || "?").charAt(0)}
              </div>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-sm leading-none flex items-center gap-2">
              {contributor.name}
              {contributor.active === false && (
                <span className="text-[10px] bg-destructive/20 text-destructive px-1.5 py-0.5 rounded-sm flex items-center gap-1"><EyeOff className="w-3 h-3"/> Hidden</span>
              )}
              {contributor.isLead && (
                <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-sm">Lead</span>
              )}
              {contributor.isAdvisor && (
                <span className="text-[10px] bg-blue-500/20 text-blue-500 px-1.5 py-0.5 rounded-sm">Advisor</span>
              )}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">{contributor.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => openModal({
              id: contributor.id,
              name: contributor.name || "",
              role: contributor.role || "",
              description: contributor.description || "",
              imageUrl: contributor.imageUrl || "",
              linkedinUrl: contributor.linkedinUrl || "",
              githubUrl: contributor.githubUrl || "",
              portfolioUrl: contributor.portfolioUrl || "",
              isLead: contributor.isLead || false,
              isAdvisor: contributor.isAdvisor || false,
              active: contributor.active !== false,
              designation: contributor.designation || "",
              department: contributor.department || "",
              batch: contributor.batch || ""
            })}
            className="text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
            aria-label="Edit contributor"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button 
            onClick={() => handleDelete(contributor.id, contributor.name)}
            className="text-muted-foreground hover:text-destructive p-1 rounded-md transition-colors"
            aria-label="Remove contributor"
          >
            <UserX className="h-4 w-4" />
          </button>
        </div>
      </div>
      
      <div className="flex items-center gap-2 text-muted-foreground mt-2 text-xs">
        {contributor.githubUrl ? (
          <a href={contributor.githubUrl} target="_blank" rel="noreferrer" className="hover:text-foreground">
            <Code className="h-4 w-4" />
          </a>
        ) : null}
        {contributor.linkedinUrl ? (
          <a href={contributor.linkedinUrl} target="_blank" rel="noreferrer" className="hover:text-foreground text-[#0077b5]">
            <Briefcase className="h-4 w-4" />
          </a>
        ) : null}
        {!contributor.githubUrl && !contributor.linkedinUrl && (
          <span className="opacity-50">No links added</span>
        )}
      </div>
    </Card>
  );

  return (
    <Panel
      title="Developers & Contributors"
      description="Manage the list of contributors shown on the About page."
    >
      <Tabs defaultValue="all" className="w-full">
        <div className="flex justify-between items-center mb-6">
          <TabsList className="grid w-full max-w-sm grid-cols-3">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="advisors">Advisors</TabsTrigger>
            <TabsTrigger value="contributors">Team</TabsTrigger>
          </TabsList>
          <AdminButton onClick={() => openModal()}>Add Contributor</AdminButton>
        </div>

        <div>
          {loading ? (
            <div className="py-12 flex justify-center text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : contributors.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground border rounded-xl border-dashed">
              No contributors added yet.
            </div>
          ) : (
            <>
              <TabsContent value="all" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-0">
                {contributors.map(renderContributorCard)}
              </TabsContent>
              <TabsContent value="advisors" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-0">
                {contributors.filter(c => c.isAdvisor).length > 0 ? (
                  contributors.filter(c => c.isAdvisor).map(renderContributorCard)
                ) : (
                  <div className="col-span-full py-12 text-center text-muted-foreground border rounded-xl border-dashed">No advisors found.</div>
                )}
              </TabsContent>
              <TabsContent value="contributors" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-0">
                {contributors.filter(c => !c.isAdvisor).length > 0 ? (
                  contributors.filter(c => !c.isAdvisor).map(renderContributorCard)
                ) : (
                  <div className="col-span-full py-12 text-center text-muted-foreground border rounded-xl border-dashed">No team members found.</div>
                )}
              </TabsContent>
            </>
          )}
        </div>
      </Tabs>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{formData.id ? "Edit Contributor" : "Add Contributor"}</h2>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">Active (Show in site)</span>
                <Switch 
                  checked={formData.active !== false} 
                  onCheckedChange={(checked) => setFormData({...formData, active: checked})}
                />
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={formData.isLead} 
                    onChange={e => setFormData({...formData, isLead: e.target.checked, isAdvisor: e.target.checked ? false : formData.isAdvisor})} 
                    className="rounded border-border" 
                  />
                  Is Lead Developer?
                </label>
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={formData.isAdvisor} 
                    onChange={e => setFormData({...formData, isAdvisor: e.target.checked, isLead: e.target.checked ? false : formData.isLead})} 
                    className="rounded border-border" 
                  />
                  Is Advisor?
                </label>
              </div>
              
              <Field label="Name" value={formData.name} onChange={v => setFormData({...formData, name: v})} placeholder="e.g. John Doe" />
              <Field label="Role" value={formData.role} onChange={v => setFormData({...formData, role: v})} placeholder="e.g. UI Designer" />
              
              <div className="grid grid-cols-2 gap-3">
                <Field label="Department (optional)" value={formData.department} onChange={v => setFormData({...formData, department: v})} placeholder="e.g. SWE" />
                <Field label="Batch (optional)" value={formData.batch} onChange={v => setFormData({...formData, batch: v})} placeholder="e.g. 41" />
              </div>
              
              {formData.isLead && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Description (For Lead Developer)</label>
                  <textarea 
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    placeholder="Short bio about the lead developer..."
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[80px]"
                  />
                </div>
              )}

              {formData.isAdvisor && (
                <Field 
                  label="Designation (For Advisor)" 
                  value={formData.designation} 
                  onChange={v => setFormData({...formData, designation: v})} 
                  placeholder="e.g. Assistant Professor, SWE" 
                />
              )}
              
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Image</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input 
                      type="text" 
                      value={formData.imageUrl} 
                      onChange={e => setFormData({...formData, imageUrl: e.target.value})}
                      placeholder="Image URL or upload..."
                      className="w-full rounded-md border border-input bg-transparent px-3 py-1.5 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                  <div className="relative overflow-hidden shrink-0">
                    <AdminButton type="button" disabled={uploadingImage} variant="secondary" className="px-3 h-[34px]">
                      {uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : "Upload"}
                    </AdminButton>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" 
                    />
                  </div>
                </div>
                {formData.imageUrl && (
                  <div className="mt-2 h-16 w-16 rounded-md overflow-hidden border">
                    <img src={formData.imageUrl} alt="Preview" className="h-full w-full object-cover" />
                  </div>
                )}
              </div>
              
              <Field label="Portfolio URL (optional)" value={formData.portfolioUrl} onChange={v => setFormData({...formData, portfolioUrl: v})} placeholder="https://mustakim.iam.bd" />
              
              <div className="grid grid-cols-2 gap-3">
                <Field label="GitHub URL (optional)" value={formData.githubUrl} onChange={v => setFormData({...formData, githubUrl: v})} placeholder="https://github.com/..." />
                <Field label="LinkedIn URL (optional)" value={formData.linkedinUrl} onChange={v => setFormData({...formData, linkedinUrl: v})} placeholder="https://linkedin.com/..." />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <AdminButton variant="ghost" onClick={() => setModalOpen(false)}>Cancel</AdminButton>
              <AdminButton onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2 inline" /> : null}
                Save Contributor
              </AdminButton>
            </div>
          </Card>
        </div>
      )}
    </Panel>
  );
}
