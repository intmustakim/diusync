"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { ref, onValue, push, set, remove } from "firebase/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Heart, Search, Trash2, Edit2, Plus, Phone, Calendar as CalendarIcon, Droplet } from "lucide-react";
import { toast } from "sonner";

interface Donor {
  id: string;
  name: string;
  bloodGroup: string;
  phone: string;
  department: string;
  batch: string;
  lastDonationDate: string;
  timestamp: string;
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function BloodDonorsPanel() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    bloodGroup: "",
    phone: "",
    department: "",
    batch: "",
    lastDonationDate: "",
  });

  useEffect(() => {
    const donorsRef = ref(db, "blood_donors");
    const unsubscribe = onValue(donorsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const donorsList = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        })) as Donor[];
        
        // Sort by most recently added
        donorsList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setDonors(donorsList);
      } else {
        setDonors([]);
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching donors:", error);
      toast.error("Failed to load donors");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredDonors = donors.filter(donor => {
    const searchLower = searchQuery.toLowerCase();
    return (
      donor.name.toLowerCase().includes(searchLower) ||
      donor.bloodGroup.toLowerCase().includes(searchLower) ||
      donor.phone.includes(searchLower) ||
      donor.department.toLowerCase().includes(searchLower)
    );
  });

  const resetForm = () => {
    setFormData({
      name: "",
      bloodGroup: "",
      phone: "",
      department: "",
      batch: "",
      lastDonationDate: "",
    });
    setIsEditMode(false);
    setEditingId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (donor: Donor) => {
    resetForm();
    setIsEditMode(true);
    setEditingId(donor.id);
    setFormData({
      name: donor.name,
      bloodGroup: donor.bloodGroup,
      phone: donor.phone,
      department: donor.department || "",
      batch: donor.batch || "",
      lastDonationDate: donor.lastDonationDate || "",
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name} from the donors list?`)) {
      return;
    }
    try {
      await remove(ref(db, `blood_donors/${id}`));
      toast.success("Donor deleted successfully");
    } catch (error) {
      console.error("Error deleting donor:", error);
      toast.error("Failed to delete donor");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.bloodGroup || !formData.phone) {
      toast.error("Name, Blood Group, and Phone are required");
      return;
    }

    setSubmitting(true);
    try {
      if (isEditMode && editingId) {
        // Update existing donor
        const donorRef = ref(db, `blood_donors/${editingId}`);
        await set(donorRef, {
          ...formData,
          // Preserve existing timestamp if possible, or add an updated one.
          // For simplicity, we just update the fields. The user might want an updatedAt field, but we'll keep the structure same.
          timestamp: donors.find(d => d.id === editingId)?.timestamp || new Date().toISOString()
        });
        toast.success("Donor updated successfully");
      } else {
        // Add new donor
        const donorsRef = ref(db, "blood_donors");
        await push(donorsRef, {
          ...formData,
          timestamp: new Date().toISOString(),
        });
        toast.success("Donor added successfully");
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Error saving donor:", error);
      toast.error("Failed to save donor");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Blood Donors</h2>
          <p className="text-muted-foreground">Manage the blood donation directory.</p>
        </div>
        <Button onClick={handleOpenAdd} className="gap-2">
          <Plus className="h-4 w-4" /> Add Donor
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Directory</CardTitle>
              <CardDescription>All registered blood donors.</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search donors..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <span className="text-sm text-muted-foreground">Loading donors...</span>
            </div>
          ) : filteredDonors.length === 0 ? (
            <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed">
              <Heart className="h-8 w-8 text-muted-foreground/50" />
              <span className="text-sm text-muted-foreground">No donors found</span>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Donor</TableHead>
                    <TableHead>Blood Group</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Info</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDonors.map((donor) => (
                    <TableRow key={donor.id}>
                      <TableCell className="font-medium">
                        {donor.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="destructive" className="bg-red-500/10 text-red-600 hover:bg-red-500/20 border-red-500/20">
                          <Droplet className="mr-1 h-3 w-3" />
                          {donor.bloodGroup}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Phone className="mr-2 h-3 w-3" />
                          {donor.phone}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {donor.department && <span>{donor.department}</span>}
                          {donor.batch && <span className="text-muted-foreground"> • Batch {donor.batch}</span>}
                        </div>
                        {donor.lastDonationDate && (
                          <div className="flex items-center text-xs text-muted-foreground mt-1">
                            <CalendarIcon className="mr-1 h-3 w-3" />
                            Last: {new Date(donor.lastDonationDate).toLocaleDateString()}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="icon" onClick={() => handleOpenEdit(donor)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => handleDelete(donor.id, donor.name)} className="text-destructive hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{isEditMode ? "Edit Donor" : "Add New Donor"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="bloodGroup">Blood Group *</Label>
                <Select
                  value={formData.bloodGroup}
                  onValueChange={(value) => setFormData({ ...formData, bloodGroup: value })}
                  required
                >
                  <SelectTrigger id="bloodGroup">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {BLOOD_GROUPS.map((group) => (
                      <SelectItem key={group} value={group}>
                        {group}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="01..."
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  placeholder="e.g. CSE"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="batch">Batch</Label>
                <Input
                  id="batch"
                  value={formData.batch}
                  onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                  placeholder="e.g. 64"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="lastDonation">Last Donation Date</Label>
              <Input
                id="lastDonation"
                type="date"
                value={formData.lastDonationDate}
                onChange={(e) => setFormData({ ...formData, lastDonationDate: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : isEditMode ? "Save Changes" : "Add Donor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
