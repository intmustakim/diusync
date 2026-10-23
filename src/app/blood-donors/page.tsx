"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Link from "next/link";
import { Heart, Search, Phone, Calendar as CalendarIcon, MapPin, Loader2, Plus, ArrowLeft, HeartPulse } from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, onValue, push, set } from "firebase/database";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { SiteFooter } from "@/components/SiteFooter";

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

export default function BloodDonorsPage() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
        })).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setDonors(donorsList);
      } else {
        setDonors([]);
      }
      setLoading(false);
    }, (error) => {
      console.error(error);
      toast.error("Failed to load donors.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.bloodGroup || !formData.phone) {
      toast.error("Name, Blood Group, and Phone are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const donorsRef = ref(db, "blood_donors");
      const newDonorRef = push(donorsRef);
      await set(newDonorRef, {
        ...formData,
        timestamp: new Date().toISOString(),
      });
      toast.success("Successfully registered as a donor!");
      setIsDialogOpen(false);
      setFormData({
        name: "",
        bloodGroup: "",
        phone: "",
        department: "",
        batch: "",
        lastDonationDate: "",
      });
    } catch (error) {
      console.error(error);
      toast.error("An error occurred during registration.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredDonors = donors.filter(donor => {
    const matchesGroup = filterGroup === "all" || donor.bloodGroup === filterGroup;
    const matchesSearch = donor.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          donor.department.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesGroup && matchesSearch;
  });

  const isAvailable = (lastDonationDate: string) => {
    if (!lastDonationDate) return true;
    const lastDate = new Date(lastDonationDate);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - lastDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 90; // 3 months roughly
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <main className="container mx-auto max-w-3xl px-4 py-8 space-y-6">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <Link href="/menu" className="w-10 h-10 flex items-center justify-center rounded-full bg-secondary/60 hover:bg-secondary text-foreground transition-all active:scale-95 shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex flex-col gap-0.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-red-500 flex items-center gap-2">
                <Heart className="h-7 w-7 fill-red-500" />
                Blood Donors
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">Find a donor or register to help others in need.</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Link href="/community/blood-donate" className="flex-1 sm:flex-initial">
              <Button
                variant="outline"
                className="w-full sm:w-auto border-red-500/40 hover:bg-red-500/10 text-red-500 font-bold rounded-xl h-11 px-4 flex items-center justify-center gap-2 shadow-sm"
              >
                <HeartPulse className="h-4 w-4 text-red-500 animate-pulse" />
                <span>রক্তের আবেদন</span>
              </Button>
            </Link>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex-1 sm:flex-initial bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl border-none shadow-[0_0_15px_rgba(239,68,68,0.25)] h-11 px-5">
                  <Plus className="mr-2 h-4 w-4" /> Register as Donor
                </Button>
              </DialogTrigger>
            <DialogContent className="w-[95vw] max-w-[440px] max-h-[90vh] overflow-y-auto rounded-3xl p-5 sm:p-6 bg-card border-border shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-foreground">Register as Blood Donor</DialogTitle>
                <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                  Your information will be visible to DIU students looking for blood.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleRegister} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input 
                    id="name" 
                    placeholder="e.g. Mustakim" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Blood Group *</Label>
                    <Select value={formData.bloodGroup} onValueChange={(val) => setFormData({...formData, bloodGroup: val})} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {BLOOD_GROUPS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input 
                      id="phone" 
                      type="tel" 
                      placeholder="01XXXXXXXXX" 
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dept">Department</Label>
                    <Input 
                      id="dept" 
                      placeholder="e.g. CSE" 
                      value={formData.department}
                      onChange={(e) => setFormData({...formData, department: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="batch">Batch</Label>
                    <Input 
                      id="batch" 
                      placeholder="e.g. 64" 
                      value={formData.batch}
                      onChange={(e) => setFormData({...formData, batch: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Last Donation Date (Optional)</Label>
                  <Input 
                    id="date" 
                    type="date" 
                    value={formData.lastDonationDate}
                    onChange={(e) => setFormData({...formData, lastDonationDate: e.target.value})}
                  />
                </div>
                <Button type="submit" className="w-full bg-red-500 hover:bg-red-600 text-white" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Submit"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or department..." 
              className="pl-9 bg-card border-border/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={filterGroup} onValueChange={setFilterGroup}>
            <SelectTrigger className="w-full sm:w-[140px] bg-card border-border/50">
              <SelectValue placeholder="Blood Group" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Groups</SelectItem>
              {BLOOD_GROUPS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Donors List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin mb-4 text-red-500" />
            <p>Loading donors...</p>
          </div>
        ) : filteredDonors.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4 bg-card rounded-[24px] border border-border/40 border-dashed">
            <Heart className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <h3 className="font-semibold text-lg mb-1">No Donors Found</h3>
            <p className="text-sm text-muted-foreground">
              We couldn't find any donors matching your criteria. Be the first to register!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDonors.map((donor) => {
              const available = isAvailable(donor.lastDonationDate);
              return (
                <Card key={donor.id} className="overflow-hidden border border-border/40 hover:border-red-500/50 hover:shadow-[0_0_15px_rgba(239,68,68,0.1)] transition-all duration-300">
                  <CardContent className="p-0">
                    <div className="p-5">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex gap-4">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-inner
                            ${available ? 'bg-gradient-to-br from-red-500 to-red-600 text-white shadow-red-500/20' : 'bg-muted text-muted-foreground'}
                          `}>
                            <span className="text-xl font-black">{donor.bloodGroup}</span>
                          </div>
                          <div className="flex flex-col justify-center">
                            <h3 className="font-bold text-foreground text-lg leading-tight">{donor.name}</h3>
                            {donor.department && (
                              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {donor.department} {donor.batch && `(Batch ${donor.batch})`}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider shrink-0 ${
                          available ? 'bg-green-500/15 text-green-600 dark:text-green-400' : 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-400'
                        }`}>
                          {available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                      
                      {donor.lastDonationDate && (
                         <div className="flex items-center gap-2 text-xs font-medium bg-muted/30 px-3 py-2 rounded-lg mb-4 text-muted-foreground">
                            <CalendarIcon className="w-4 h-4 text-primary" />
                            Last Donated: <span className="text-foreground font-bold">{donor.lastDonationDate}</span>
                         </div>
                      )}

                      <a href={`tel:${donor.phone}`} className="flex items-center justify-center gap-2 w-full py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-colors text-sm font-bold shadow-md shadow-red-500/20 active:scale-[0.98]">
                        <Phone className="h-4 w-4" />
                        {donor.phone}
                      </a>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

      </main>

      <SiteFooter />
    </div>
  );
}
