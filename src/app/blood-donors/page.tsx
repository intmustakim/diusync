"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Heart,
  Search,
  Phone,
  Calendar,
  MapPin,
  Loader2,
  Plus,
  HeartPulse,
  ChevronDown,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, onValue, push, set } from "firebase/database";
import { fetchDbRest } from "@/lib/db";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SiteFooter } from "@/components/SiteFooter";
import "./blood-donors.css";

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

// Default donors from DIU Sync reference template
const DEFAULT_DONORS: Donor[] = [
  {
    id: "sample-1",
    name: "Md. Junaid Hasan",
    bloodGroup: "O+",
    phone: "01552374809",
    department: "SWE",
    batch: "48",
    lastDonationDate: "",
    timestamp: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "sample-2",
    name: "Shadman Shakib",
    bloodGroup: "AB-",
    phone: "01301688069",
    department: "SWE",
    batch: "48",
    lastDonationDate: "2026-08-24",
    timestamp: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "sample-3",
    name: "Abdullah Tashfiq",
    bloodGroup: "A+",
    phone: "+8801973277826",
    department: "EEE",
    batch: "20",
    lastDonationDate: "2026-09-03",
    timestamp: "2026-01-03T00:00:00.000Z",
  },
];

export default function BloodDonorsPage() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  // Donor Registration Form State
  const [formData, setFormData] = useState({
    name: "",
    bloodGroup: "O+",
    phone: "",
    department: "SWE",
    batch: "",
    lastDonationDate: "",
  });

  // Emergency Blood Request Form State
  const [requestData, setRequestData] = useState({
    patientName: "",
    bloodGroup: "A+",
    hospital: "",
    phone: "",
    bagsNeeded: "1",
    urgency: "Immediate",
  });

  useEffect(() => {
    let isActive = true;
    let settledViaSdk = false;

    const mapDonors = (data: Record<string, any> | null) => {
      if (!data) return DEFAULT_DONORS;
      const list = Object.keys(data)
        .map((key) => ({
          id: key,
          ...data[key],
        }))
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
      return list.length > 0 ? list : DEFAULT_DONORS;
    };

    const tryRestFallback = async () => {
      try {
        const restVal = await fetchDbRest<Record<string, any>>("blood_donors", 5000);
        if (!isActive || settledViaSdk) return;
        setDonors(mapDonors(restVal));
      } catch (err) {
        if (!isActive || settledViaSdk) return;
        console.warn("Blood donors REST fallback failed:", err);
        setDonors(DEFAULT_DONORS);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    const fallbackTimer = setTimeout(() => {
      if (!settledViaSdk) void tryRestFallback();
    }, 2800);

    const donorsRef = ref(db, "blood_donors");
    const unsubscribe = onValue(
      donorsRef,
      (snapshot) => {
        if (!isActive) return;
        settledViaSdk = true;
        clearTimeout(fallbackTimer);
        setDonors(mapDonors(snapshot.exists() ? snapshot.val() : null));
        setLoading(false);
      },
      (error) => {
        if (!isActive) return;
        clearTimeout(fallbackTimer);
        console.warn("Blood donors listener error, trying REST fallback:", error);
        void tryRestFallback();
      }
    );

    return () => {
      isActive = false;
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.bloodGroup || !formData.phone.trim()) {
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
        bloodGroup: "O+",
        phone: "",
        department: "SWE",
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

  const handleSendBloodRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestData.patientName.trim() || !requestData.hospital.trim() || !requestData.phone.trim()) {
      toast.error("Please fill in patient name, hospital, and contact phone.");
      return;
    }

    setIsSubmittingRequest(true);
    try {
      const reqRef = ref(db, "blood_requests");
      const newReq = push(reqRef);
      await set(newReq, {
        ...requestData,
        timestamp: new Date().toISOString(),
      });
      toast.success("Emergency blood request posted to campus network!");
      setIsRequestDialogOpen(false);
      setRequestData({
        patientName: "",
        bloodGroup: "A+",
        hospital: "",
        phone: "",
        bagsNeeded: "1",
        urgency: "Immediate",
      });
    } catch (error) {
      console.error(error);
      toast.error("Failed to post request. Please contact maintainers directly.");
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const isAvailable = (lastDonationDate: string) => {
    if (!lastDonationDate) return true;
    const lastDate = new Date(lastDonationDate);
    const today = new Date();
    const diffTime = today.getTime() - lastDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 90; // 90 days required between donations
  };

  const activeDonors = useMemo(() => {
    if (donors.length === 0 && !loading) {
      return DEFAULT_DONORS;
    }
    return donors;
  }, [donors, loading]);

  const filteredDonors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const bg = filterGroup.trim();

    return activeDonors.filter((donor) => {
      const matchesGroup = !bg || donor.bloodGroup === bg;
      const combined = `${donor.name} ${donor.department}`.toLowerCase();
      const matchesSearch = !q || combined.includes(q);
      return matchesGroup && matchesSearch;
    });
  }, [activeDonors, searchQuery, filterGroup]);

  return (
    <div className="bd-page flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="flex-1 w-full">
        <div className="w">
          {/* ============================================================== */}
          {/* HERO SECTION                                                   */}
          {/* ============================================================== */}
          <div className="ph">
            <div>
              <span className="ey">
                <Heart className="i" strokeWidth={1.7} />
                Emergency network
              </span>
              <h1>Blood Donors Directory</h1>
              <p>Find student blood donors on campus or register yourself to help save lives.</p>
            </div>
            <div className="bt">
              <button
                type="button"
                className="btn cursor-pointer"
                onClick={() => setIsRequestDialogOpen(true)}
              >
                <HeartPulse className="i" strokeWidth={1.7} />
                রক্তের আবেদন
              </button>
              <button
                type="button"
                className="btn p cursor-pointer"
                onClick={() => setIsDialogOpen(true)}
              >
                <Plus className="i" strokeWidth={1.7} />
                Register as donor
              </button>
            </div>
          </div>

          {/* ============================================================== */}
          {/* SEARCH & FILTER BAR                                            */}
          {/* ============================================================== */}
          <div className="tl">
            <label className="fl q">
              <Search className="i" strokeWidth={1.7} />
              <input
                id="q"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or department…"
                aria-label="Search donors"
              />
            </label>
            <label className="fl sel">
              <select
                id="bg"
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
                aria-label="Blood group"
              >
                <option value="">All blood groups</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
              <ChevronDown className="i" strokeWidth={1.7} />
            </label>
          </div>

          {/* ============================================================== */}
          {/* COUNT TEXT                                                     */}
          {/* ============================================================== */}
          <div className="cnt" id="cnt">
            {loading
              ? "Loading donors..."
              : `${filteredDonors.length} ${filteredDonors.length === 1 ? "donor" : "donors"}`}
          </div>

          {/* ============================================================== */}
          {/* DONORS GRID OR EMPTY STATE                                     */}
          {/* ============================================================== */}
          <div id="out">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-14 text-[var(--mut)] gap-3 border border-dashed border-[var(--bd)] rounded-[18px]">
                <Loader2 className="w-6 h-6 animate-spin text-[var(--fg)]" />
                <span className="text-sm font-medium">Connecting to campus blood donor network...</span>
              </div>
            ) : filteredDonors.length === 0 ? (
              <div className="em">
                No donors found. Try a different name, department or blood group.
              </div>
            ) : (
              <div className="dg">
                {filteredDonors.map((donor) => {
                  const available = isAvailable(donor.lastDonationDate);
                  return (
                    <article key={donor.id} className={`dc${available ? "" : " off"}`}>
                      <div className="top">
                        <span className="bg" aria-label={`Blood group ${donor.bloodGroup}`}>
                          {donor.bloodGroup}
                        </span>
                        <div className="nm3">
                          <b>{donor.name}</b>
                          <div className="mt4">
                            <MapPin className="i" strokeWidth={1.7} />
                            {donor.department} {donor.batch ? `(Batch ${donor.batch})` : ""}
                          </div>
                        </div>
                        <span className={`sp${available ? " on" : ""}`}>
                          <i />
                          {available ? "Available" : "Unavailable"}
                        </span>
                      </div>
                      {donor.lastDonationDate ? (
                        <div className="ld">
                          <Calendar className="i" strokeWidth={1.7} />
                          Last donated: <b>{donor.lastDonationDate}</b>
                        </div>
                      ) : null}
                      <a className={`btn${available ? " p" : ""}`} href={`tel:${donor.phone}`}>
                        <Phone className="i" strokeWidth={1.7} />
                        {donor.phone}
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ============================================================== */}
      {/* REGISTER DONOR MODAL                                           */}
      {/* ============================================================== */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="bd-modal w-[95vw] max-w-[460px] p-6 rounded-[20px] bg-[var(--card)] border border-[var(--bd)] text-[var(--fg)]">
          <DialogHeader className="mb-2">
            <DialogTitle className="text-xl font-bold tracking-tight">
              Register as Blood Donor
            </DialogTitle>
            <DialogDescription className="text-sm text-[var(--mut)]">
              Your information will be visible to DIU students looking for blood in medical emergencies.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRegister} className="flex flex-col gap-4 mt-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-name" className="text-xs font-semibold text-[var(--mut)]">
                Full Name *
              </label>
              <input
                id="reg-name"
                className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)]"
                placeholder="e.g. Md. Junaid Hasan"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-bg" className="text-xs font-semibold text-[var(--mut)]">
                  Blood Group *
                </label>
                <div className="relative">
                  <select
                    id="reg-bg"
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)] appearance-none cursor-pointer"
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    required
                  >
                    {BLOOD_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="i absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--mut)]" strokeWidth={1.7} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-phone" className="text-xs font-semibold text-[var(--mut)]">
                  Phone Number *
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)] font-mono tabular-nums"
                  placeholder="01XXXXXXXXX"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-dept" className="text-xs font-semibold text-[var(--mut)]">
                  Department
                </label>
                <input
                  id="reg-dept"
                  className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)]"
                  placeholder="e.g. SWE, CSE, EEE"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-batch" className="text-xs font-semibold text-[var(--mut)]">
                  Batch
                </label>
                <input
                  id="reg-batch"
                  className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)]"
                  placeholder="e.g. 48"
                  value={formData.batch}
                  onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-date" className="text-xs font-semibold text-[var(--mut)]">
                Last Donation Date (Optional)
              </label>
              <input
                id="reg-date"
                type="date"
                className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)]"
                value={formData.lastDonationDate}
                onChange={(e) => setFormData({ ...formData, lastDonationDate: e.target.value })}
              />
            </div>

            <button
              type="submit"
              className="btn p w-full h-11 mt-2 text-sm font-semibold rounded-[10px]"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="i mr-2 animate-spin" strokeWidth={1.7} />
                  Saving donor...
                </>
              ) : (
                "Complete Registration"
              )}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* EMERGENCY BLOOD REQUEST MODAL (রক্তের আবেদন)                     */}
      {/* ============================================================== */}
      <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
        <DialogContent className="bd-modal w-[95vw] max-w-[460px] p-6 rounded-[20px] bg-[var(--card)] border border-[var(--bd)] text-[var(--fg)]">
          <DialogHeader className="mb-2">
            <DialogTitle className="text-xl font-bold tracking-tight flex items-center gap-2">
              <HeartPulse className="i text-red-500" strokeWidth={1.7} />
              জরুরী রক্তের আবেদন
            </DialogTitle>
            <DialogDescription className="text-sm text-[var(--mut)]">
              রোগীর প্রয়োজনীয় রক্ত ও হাসপাতালের তথ্য দিলে তা ড্যাশবোর্ডে ও কমিউনিটিতে প্রচারিত হবে।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSendBloodRequest} className="flex flex-col gap-4 mt-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-patient" className="text-xs font-semibold text-[var(--mut)]">
                রোগীর নাম বা বিবরণ *
              </label>
              <input
                id="req-patient"
                className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)]"
                placeholder="যেমন: মোঃ করিম (সার্জারি রোগী)"
                value={requestData.patientName}
                onChange={(e) => setRequestData({ ...requestData, patientName: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="req-bg" className="text-xs font-semibold text-[var(--mut)]">
                  প্রয়োজনীয় রক্তের গ্রুপ *
                </label>
                <div className="relative">
                  <select
                    id="req-bg"
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)] appearance-none cursor-pointer"
                    value={requestData.bloodGroup}
                    onChange={(e) => setRequestData({ ...requestData, bloodGroup: e.target.value })}
                    required
                  >
                    {BLOOD_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="i absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--mut)]" strokeWidth={1.7} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="req-bags" className="text-xs font-semibold text-[var(--mut)]">
                  ব্যাগের পরিমাণ
                </label>
                <input
                  id="req-bags"
                  className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)]"
                  placeholder="যেমন: ১ ব্যাগ"
                  value={requestData.bagsNeeded}
                  onChange={(e) => setRequestData({ ...requestData, bagsNeeded: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-hosp" className="text-xs font-semibold text-[var(--mut)]">
                হাসপাতাল ও লোকেশন *
              </label>
              <input
                id="req-hosp"
                className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)]"
                placeholder="যেমন: এনাম মেডিকেল কলেজ, সাভার"
                value={requestData.hospital}
                onChange={(e) => setRequestData({ ...requestData, hospital: e.target.value })}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-phone" className="text-xs font-semibold text-[var(--mut)]">
                যোগাযোগের ফোন নম্বর *
              </label>
              <input
                id="req-phone"
                type="tel"
                className="h-11 px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-sm outline-none focus:border-[var(--fg)] font-mono tabular-nums"
                placeholder="01XXXXXXXXX"
                value={requestData.phone}
                onChange={(e) => setRequestData({ ...requestData, phone: e.target.value })}
                required
              />
            </div>

            <button
              type="submit"
              className="btn p w-full h-11 mt-2 text-sm font-semibold rounded-[10px]"
              disabled={isSubmittingRequest}
            >
              {isSubmittingRequest ? (
                <>
                  <Loader2 className="i mr-2 animate-spin" strokeWidth={1.7} />
                  আবেদন পাঠানো হচ্ছে...
                </>
              ) : (
                "রক্তের আবেদন সাবমিট করুন"
              )}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <SiteFooter />
    </div>
  );
}
