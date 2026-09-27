"use client";

import { useState, useEffect, useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Check, X, ShieldCheck, Settings, Plus, UserPlus } from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, onValue, update, remove, set, push, serverTimestamp } from "firebase/database";
import { useDepartments, useActiveVersionId, useDirectory } from "@/lib/db";
import { DEFAULT_DEPARTMENT } from "@/lib/departments";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function CRManagerPanel() {
  const { departments } = useDepartments();
  const [activeTab, setActiveTab] = useState("crs");
  const [requests, setRequests] = useState<any[]>([]);
  const [approvedCRs, setApprovedCRs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Manual CR state
  const [isAddingCR, setIsAddingCR] = useState(false);
  const [newCRName, setNewCRName] = useState("");
  const [newCREmail, setNewCREmail] = useState("");
  const [newCRDept, setNewCRDept] = useState("");
  const [newCRBatch, setNewCRBatch] = useState("");
  const [newCRSection, setNewCRSection] = useState("");
  const [addingCR, setAddingCR] = useState(false);

  const [editingCRId, setEditingCRId] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>({});

  const { versionId } = useActiveVersionId(editData.department || (departments.length > 0 ? departments[0].id : DEFAULT_DEPARTMENT.id));
  const { directory } = useDirectory(versionId);

  const batches = useMemo(() => {
    return Object.keys(directory).sort((a, b) => parseInt(a) - parseInt(b));
  }, [directory]);

  const sections = useMemo(() => {
    if (editData.batch === "All") {
      const s = new Set<string>();
      Object.values(directory).forEach(secList => (secList as string[]).forEach(sec => s.add(sec)));
      return Array.from(s).sort();
    }
    return [...(directory[editData.batch] || [])].sort();
  }, [directory, editData.batch]);

  // Settings State
  const [fastTrackLinks, setFastTrackLinks] = useState<any[]>([]);
  const [communityLinks, setCommunityLinks] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const requestsRef = ref(db, 'crRequests');
    
    const unsubscribe = onValue(requestsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const reqList = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setRequests(reqList.filter(req => req.status === 'pending'));
        setApprovedCRs(reqList.filter(req => req.status === 'approved'));
      } else {
        setRequests([]);
        setApprovedCRs([]);
      }
      setLoading(false);
    });

    const settingsRef = ref(db, 'crSettings');
    onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        setFastTrackLinks(snapshot.val().fastTrackLinks || []);
        setCommunityLinks(snapshot.val().communityLinks || []);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleApprove = async (id: string) => {
    await update(ref(db, `crRequests/${id}`), { status: 'approved' });
  };

  const handleReject = async (id: string) => {
    await update(ref(db, `crRequests/${id}`), { status: 'rejected' });
  };

  const handleRevoke = async (id: string) => {
    if (confirm("Are you sure you want to revoke this CR's access?")) {
      await remove(ref(db, `crRequests/${id}`));
    }
  };

  const handleEditSave = async (id: string) => {
    if (id === 'new') {
      if (!editData.email || !editData.department || !editData.batch || !editData.section) {
        alert("Please fill in Department, Batch, Section and Email.");
        return;
      }
      const newRef = push(ref(db, 'crRequests'));
      await set(newRef, {
        userName: editData.name || editData.email.split('@')[0],
        userEmail: editData.email,
        department: editData.department,
        batch: editData.batch,
        section: editData.section,
        status: 'approved',
        createdAt: serverTimestamp(),
        userId: 'manual_' + Date.now(),
        ...editData
      });
    } else {
      await update(ref(db, `crRequests/${id}`), editData);
    }
    setEditingCRId(null);
  };

  const saveSettings = async () => {
    setSaving(true);
    await set(ref(db, 'crSettings'), {
      fastTrackLinks,
      communityLinks
    });
    setSaving(false);
    alert("Settings saved successfully!");
  };

  const handleAddCR = async () => {
    if (!newCREmail || !newCRDept || !newCRBatch || !newCRSection) return;
    setAddingCR(true);
    try {
      const requestsRef = ref(db, 'crRequests');
      await push(requestsRef, {
        userName: newCRName || newCREmail.split('@')[0],
        userEmail: newCREmail,
        department: newCRDept,
        batch: newCRBatch,
        section: newCRSection,
        status: 'approved',
        createdAt: serverTimestamp(),
        userId: 'manual_' + Date.now() // specific id mapping if logged manually
      });
      setIsAddingCR(false);
      setNewCRName("");
      setNewCREmail("");
      setNewCRDept("");
      setNewCRBatch("");
      setNewCRSection("");
    } catch (e) {
      console.error(e);
    }
    setAddingCR(false);
  };

  const addLink = (listType: 'fastTrack' | 'community') => {
    const newLink = { id: Date.now().toString(), platform: 'facebook', label: 'New Link', url: '' };
    if (listType === 'fastTrack') {
      setFastTrackLinks([...fastTrackLinks, newLink]);
    } else {
      setCommunityLinks([...communityLinks, newLink]);
    }
  };

  const updateLink = (listType: 'fastTrack' | 'community', id: string, field: string, value: string) => {
    const updater = (links: any[]) => links.map(l => l.id === id ? { ...l, [field]: value } : l);
    if (listType === 'fastTrack') {
      setFastTrackLinks(updater(fastTrackLinks));
    } else {
      setCommunityLinks(updater(communityLinks));
    }
  };

  const removeLink = (listType: 'fastTrack' | 'community', id: string) => {
    if (listType === 'fastTrack') {
      setFastTrackLinks(fastTrackLinks.filter(l => l.id !== id));
    } else {
      setCommunityLinks(communityLinks.filter(l => l.id !== id));
    }
  };

  const renderLinkEditor = (title: string, desc: string, links: any[], listType: 'fastTrack' | 'community') => (
    <div className="space-y-4 mb-8">
      <div>
        <h4 className="text-md font-medium text-slate-200">{title}</h4>
        <p className="text-sm text-slate-400">{desc}</p>
      </div>
      
      {links.map((link) => (
        <div key={link.id} className="flex gap-2 items-center bg-black/20 p-3 rounded-lg border border-slate-800">
          <select 
            value={link.platform} 
            onChange={(e) => updateLink(listType, link.id, 'platform', e.target.value)}
            className="bg-[#13141a] border border-slate-700 rounded py-2 px-2 text-sm text-slate-200 focus:outline-none"
          >
            <option value="facebook">Facebook</option>
            <option value="telegram">Telegram</option>
            <option value="discord">Discord</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="other">Other</option>
          </select>
          <input 
            type="text" 
            value={link.label}
            onChange={(e) => updateLink(listType, link.id, 'label', e.target.value)}
            placeholder="Label (e.g. CR Channel)" 
            className="w-32 bg-black/40 border border-slate-800 rounded py-2 px-3 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <input 
            type="text" 
            value={link.url}
            onChange={(e) => updateLink(listType, link.id, 'url', e.target.value)}
            placeholder="URL (https://...)" 
            className="flex-1 bg-black/40 border border-slate-800 rounded py-2 px-3 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <Button variant="ghost" size="icon" onClick={() => removeLink(listType, link.id)} className="text-red-400 hover:text-red-300 hover:bg-red-900/20">
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => addLink(listType)} className="border-slate-700 text-slate-300 hover:text-white">
        <Plus className="w-4 h-4 mr-2" /> Add Link
      </Button>
    </div>
  );

  if (loading) {
    return <div className="p-8 text-center text-slate-400 animate-pulse">Loading CR data...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">CR Manager</h2>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:w-[400px]">
          <TabsTrigger value="crs">CRs List</TabsTrigger>
          <TabsTrigger value="settings">CR Settings</TabsTrigger>
        </TabsList>
        
        <TabsContent value="crs" className="mt-6 space-y-8">
          
          {/* Pending Requests */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              Pending Requests <Badge variant="secondary">{requests.length}</Badge>
            </h3>
            <div className="rounded-md border border-slate-800 bg-black/20">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 bg-slate-900/50">
                    <TableHead>User</TableHead>
                    <TableHead>Dept</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center h-24 text-slate-400">
                        No pending requests.
                      </TableCell>
                    </TableRow>
                  ) : (
                    requests.map((req) => (
                      <TableRow key={req.id} className="border-slate-800">
                        <TableCell className="font-medium">
                          <div className="flex flex-col">
                            <span>{req.userName || 'Unknown'}</span>
                            <span className="text-xs text-slate-400">{req.userEmail}</span>
                          </div>
                        </TableCell>
                        <TableCell>{req.department}</TableCell>
                        <TableCell>{req.batch}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-blue-900/20 text-blue-400 border-blue-900">
                            {req.section}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-400 text-sm">
                          {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : 'N/A'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-green-400 hover:text-green-300 hover:bg-green-900/20" onClick={() => handleApprove(req.id)}>
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-900/20" onClick={() => handleReject(req.id)}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Active CRs */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                Active CRs <Badge variant="secondary">{approvedCRs.length}</Badge>
              </h3>
              <Button size="sm" variant="outline" className="gap-2" onClick={() => {
                setEditData({ department: '', batch: '', section: '', name: '', email: '' });
                setEditingCRId('new');
              }}>
                <UserPlus className="w-4 h-4" />
                Add CR Manually
              </Button>
            </div>

            <div className="rounded-md border border-slate-800 bg-black/20">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 bg-slate-900/50">
                    <TableHead>User</TableHead>
                    <TableHead>Dept</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {approvedCRs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center h-24 text-slate-400">
                        No active CRs found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    approvedCRs.map((cr) => (
                      <TableRow key={cr.id} className="border-slate-800">
                        <TableCell className="font-medium">
                          <div className="flex flex-col">
                            <span>{cr.userName || 'Unknown'}</span>
                            <span className="text-xs text-slate-400">{cr.userEmail}</span>
                          </div>
                        </TableCell>
                        <TableCell>{cr.department}</TableCell>
                        <TableCell>{cr.batch}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-blue-900/20 text-blue-400 border-blue-900">
                            {cr.section}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400 bg-emerald-900/20 w-fit px-2 py-0.5 rounded-full border border-emerald-900">
                            <ShieldCheck className="w-3 h-3" />
                            Active
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-blue-400 hover:text-blue-300 hover:bg-blue-900/20"
                              onClick={() => {
                                setEditingCRId(cr.id);
                                setEditData({ 
                                  userPhoto: cr.userPhoto || cr.photo || "",
                                  userName: cr.userName || cr.name || "", 
                                  studentId: cr.studentId || "",
                                  userEmail: cr.userEmail || cr.email || "", 
                                  personalPhone: cr.personalPhone || "",
                                  facebookId: cr.facebookId || "",
                                  personalWhatsapp: cr.personalWhatsapp || "",
                                  telegramNumber: cr.telegramNumber || "",
                                  department: cr.department, 
                                  batch: cr.batch, 
                                  section: cr.section 
                                });
                              }}
                            >
                              Edit
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                              onClick={() => handleRevoke(cr.id)}
                            >
                              Remove
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="settings" className="mt-6 space-y-6 max-w-2xl">
          <div className="bg-[#13141a] rounded-xl p-6 border border-slate-800">
            <div className="mb-6">
              <h3 className="text-lg font-semibold flex items-center gap-2 mb-1">
                <Settings className="w-5 h-5 text-blue-400" />
                CR Verification Settings
              </h3>
              <p className="text-sm text-slate-400">
                Configure the fast-track approval links shown to students after they submit a CR access request.
              </p>
            </div>

            {renderLinkEditor(
              "Fast-Track Approval Links",
              "Links shown prominently for immediate CR verification.",
              fastTrackLinks,
              'fastTrack'
            )}

            <div className="w-full h-px bg-slate-800 my-6"></div>

            {renderLinkEditor(
              "General Community Links",
              "Secondary links shown below for general student communities.",
              communityLinks,
              'community'
            )}

            <Button onClick={saveSettings} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editingCRId} onOpenChange={(open) => !open && setEditingCRId(null)}>
        <DialogContent className="bg-[#1a1c23] border border-slate-800 text-slate-100 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit CR Information</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-slate-400">Photo URL</label>
              <input value={editData.userPhoto || ''} onChange={e => setEditData({...editData, userPhoto: e.target.value})} className="w-full bg-black/40 border border-slate-700 rounded py-2 px-3 text-sm text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Name</label>
              <input value={editData.userName || ''} onChange={e => setEditData({...editData, userName: e.target.value})} className="w-full bg-black/40 border border-slate-700 rounded py-2 px-3 text-sm text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Email</label>
              <input value={editData.userEmail || ''} onChange={e => setEditData({...editData, userEmail: e.target.value})} className="w-full bg-black/40 border border-slate-700 rounded py-2 px-3 text-sm text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Student ID</label>
              <input value={editData.studentId || ''} onChange={e => setEditData({...editData, studentId: e.target.value})} className="w-full bg-black/40 border border-slate-700 rounded py-2 px-3 text-sm text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Department</label>
              <Select value={editData.department || ''} onValueChange={v => setEditData({...editData, department: v, batch: '', section: ''})}>
                <SelectTrigger className="w-full bg-black/40 border border-slate-700 h-[38px] text-sm text-slate-100">
                  <SelectValue placeholder="Select Dept" />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1c23] border-slate-800 text-slate-100">
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id} className="focus:bg-slate-800 focus:text-slate-100 cursor-pointer">
                      {dept.id.toUpperCase()} - {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Batch</label>
              <Select value={editData.batch || ''} onValueChange={v => setEditData({...editData, batch: v, section: v === 'All' ? 'All' : ''})} disabled={!editData.department}>
                <SelectTrigger className="w-full bg-black/40 border border-slate-700 h-[38px] text-sm text-slate-100">
                  <SelectValue placeholder="Select Batch" />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1c23] border-slate-800 text-slate-100">
                  <SelectItem value="All" className="focus:bg-slate-800 focus:text-slate-100 cursor-pointer">All</SelectItem>
                  {batches.map((batch) => (
                    <SelectItem key={batch} value={batch} className="focus:bg-slate-800 focus:text-slate-100 cursor-pointer">
                      {batch}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Section</label>
              <Select value={editData.section || ''} onValueChange={v => setEditData({...editData, section: v})} disabled={!editData.batch || editData.batch === "All"}>
                <SelectTrigger className="w-full bg-black/40 border border-slate-700 h-[38px] text-sm text-slate-100">
                  <SelectValue placeholder="Select Section" />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1c23] border-slate-800 text-slate-100">
                  <SelectItem value="All" className="focus:bg-slate-800 focus:text-slate-100 cursor-pointer">All</SelectItem>
                  {sections.map((section) => (
                    <SelectItem key={section as string} value={section as string} className="focus:bg-slate-800 focus:text-slate-100 cursor-pointer">
                      {section as string}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Phone</label>
              <input value={editData.personalPhone || ''} onChange={e => setEditData({...editData, personalPhone: e.target.value})} className="w-full bg-black/40 border border-slate-700 rounded py-2 px-3 text-sm text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">WhatsApp</label>
              <input value={editData.personalWhatsapp || ''} onChange={e => setEditData({...editData, personalWhatsapp: e.target.value})} className="w-full bg-black/40 border border-slate-700 rounded py-2 px-3 text-sm text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Telegram</label>
              <input value={editData.telegramNumber || ''} onChange={e => setEditData({...editData, telegramNumber: e.target.value})} className="w-full bg-black/40 border border-slate-700 rounded py-2 px-3 text-sm text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Facebook</label>
              <input value={editData.facebookId || ''} onChange={e => setEditData({...editData, facebookId: e.target.value})} className="w-full bg-black/40 border border-slate-700 rounded py-2 px-3 text-sm text-slate-100" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditingCRId(null)} className="text-slate-400 hover:text-slate-200">Cancel</Button>
            <Button onClick={() => editingCRId && handleEditSave(editingCRId)} className="bg-blue-600 hover:bg-blue-700">Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
