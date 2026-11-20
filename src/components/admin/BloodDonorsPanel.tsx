"use client";

import { useState, useEffect, useMemo } from "react";
import { db } from "@/lib/firebase";
import { ref, onValue, push, set, remove, update } from "firebase/database";
import {
  Heart,
  Search,
  Trash2,
  Edit2,
  Plus,
  Phone,
  Calendar as CalendarIcon,
  Droplet,
  CheckCircle2,
  AlertTriangle,
  X,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import "./admin-dashboard.css";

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

const BLOOD_GROUPS = ["ALL", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function BloodDonorsPanel() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    bloodGroup: "A+",
    phone: "",
    department: "",
    batch: "",
    lastDonationDate: "",
  });

  useEffect(() => {
    const donorsRef = ref(db, "blood_donors");
    const unsubscribe = onValue(
      donorsRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const donorsList = Object.keys(data).map((key) => ({
            id: key,
            ...data[key],
          })) as Donor[];

          donorsList.sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          setDonors(donorsList);
        } else {
          setDonors([]);
        }
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching donors:", error);
        toast.error("Failed to load blood donors");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const filteredDonors = useMemo(() => {
    return donors.filter((donor) => {
      const matchesGroup = selectedGroup === "ALL" || donor.bloodGroup === selectedGroup;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        donor.name.toLowerCase().includes(q) ||
        donor.bloodGroup.toLowerCase().includes(q) ||
        donor.phone.includes(q) ||
        (donor.department && donor.department.toLowerCase().includes(q)) ||
        (donor.batch && donor.batch.toLowerCase().includes(q));
      return matchesGroup && matchesSearch;
    });
  }, [donors, selectedGroup, searchQuery]);

  const resetForm = () => {
    setFormData({
      name: "",
      bloodGroup: "A+",
      phone: "",
      department: "",
      batch: "",
      lastDonationDate: "",
    });
    setEditingId(null);
    setIsEditMode(false);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (donor: Donor) => {
    setFormData({
      name: donor.name || "",
      bloodGroup: donor.bloodGroup || "A+",
      phone: donor.phone || "",
      department: donor.department || "",
      batch: donor.batch || "",
      lastDonationDate: donor.lastDonationDate || "",
    });
    setEditingId(donor.id);
    setIsEditMode(true);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || !formData.bloodGroup) {
      toast.error("Please fill in Name, Phone, and Blood Group.");
      return;
    }

    setSubmitting(true);
    try {
      if (isEditMode && editingId) {
        await update(ref(db, `blood_donors/${editingId}`), {
          ...formData,
        });
        toast.success("Donor record updated successfully.");
      } else {
        const newRef = push(ref(db, "blood_donors"));
        await set(newRef, {
          ...formData,
          timestamp: new Date().toISOString(),
        });
        toast.success("Donor registered successfully.");
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving donor:", error);
      toast.error("Failed to save donor record.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name} from the donors directory?`)) {
      return;
    }

    try {
      await remove(ref(db, `blood_donors/${id}`));
      toast.success("Donor removed from database.");
    } catch (error) {
      console.error("Error deleting donor:", error);
      toast.error("Failed to remove donor.");
    }
  };

  return (
    <div className="diu-admin-wrap diu-donors-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Blood Donors Directory</h1>
            <p className="diu-lead-sub">
              Manage voluntary student and staff blood donors. Update donation dates, blood groups, and emergency contact numbers.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="diu-bt p"
          >
            <Plus className="h-4 w-4" /> Register New Donor
          </button>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Total Donors</small>
          <b>{donors.length}</b>
          <span>Registered lifesavers</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>O- & O+ Donors</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl text-rose-500">
              {donors.filter((d) => d.bloodGroup.startsWith("O")).length}
            </b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <Heart className="h-3 w-3" /> Universal
            </span>
          </div>
          <span>High-demand groups</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Available Groups</small>
          <b>8 Blood Types</b>
          <span>A, B, AB, O (+/-)</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Contact Access</small>
          <b>Direct Call</b>
          <span>One-tap dialing</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="diu-card p-5 mt-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--mut)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by donor name, phone number, department, or batch..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--bd)] bg-[var(--sub)] text-sm text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--mut)] font-semibold">
              {filteredDonors.length} matching {filteredDonors.length === 1 ? "donor" : "donors"}
            </span>
          </div>
        </div>

        {/* Blood Group Filter Chips */}
        <div className="diu-rtn-dept-bar" style={{ marginTop: 0 }}>
          {BLOOD_GROUPS.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setSelectedGroup(grp)}
              className={`diu-rtn-dept-chip ${selectedGroup === grp ? "active" : ""}`}
            >
              {grp}
            </button>
          ))}
        </div>
      </div>

      {/* Donors List */}
      <div className="mt-6">
        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--mut)]">
            Loading donors directory...
          </div>
        ) : filteredDonors.length === 0 ? (
          <div className="diu-card diu-doc-em p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sub)] text-rose-500">
              <Droplet className="h-7 w-7" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-bold text-[var(--fg)]">No donors found</h3>
              <p className="mt-1 text-xs text-[var(--mut)]">
                {searchQuery || selectedGroup !== "ALL"
                  ? "No registered donor matched your active filters."
                  : "No blood donors have been registered yet."}
              </p>
            </div>
          </div>
        ) : (
          <div className="diu-ver-list">
            {filteredDonors.map((donor) => (
              <div key={donor.id} className="diu-ver-item">
                <div className="diu-ver-top">
                  <div className="min-w-0">
                    <div className="diu-ver-title">
                      <span
                        className="px-2.5 py-0.5 rounded-lg text-xs font-black tracking-wider text-white"
                        style={{ background: "#e11d48" }}
                      >
                        {donor.bloodGroup}
                      </span>
                      <span className="text-[var(--fg)]">{donor.name}</span>
                    </div>

                    <div className="diu-ver-meta">
                      {donor.department ? `Dept: ${donor.department}` : ""}
                      {donor.batch ? ` · Batch: ${donor.batch}` : ""}
                      {donor.lastDonationDate ? ` · Last Donated: ${donor.lastDonationDate}` : ""}
                    </div>

                    <div className="diu-ver-tags">
                      <a
                        href={`tel:${donor.phone}`}
                        className="diu-rtn-tag room font-mono font-bold"
                      >
                        <Phone className="h-3 w-3" />
                        {donor.phone}
                      </a>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="diu-ver-actions">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(donor)}
                      className="diu-bt sm"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(donor.id, donor.name)}
                      className="diu-bt cf sm"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Donor Modal */}
      {isModalOpen && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="diu-modal-box max-w-md animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <div className="flex items-center gap-2">
                <Droplet className="h-5 w-5 text-rose-500" />
                <h3 className="text-base font-bold text-[var(--fg)]">
                  {isEditMode ? "Edit Donor Details" : "Register New Donor"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="diu-modal-body space-y-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. John Doe"
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[var(--fg)]">Blood Group *</label>
                    <select
                      value={formData.bloodGroup}
                      onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] font-bold outline-none focus:border-[var(--fg)]"
                    >
                      {BLOOD_GROUPS.filter((g) => g !== "ALL").map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[var(--fg)]">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="017XXXXXXXX"
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[var(--fg)]">Department</label>
                    <input
                      type="text"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      placeholder="SWE, CSE..."
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[var(--fg)]">Batch</label>
                    <input
                      type="text"
                      value={formData.batch}
                      onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                      placeholder="e.g. 64"
                      className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--fg)]">Last Donated Date</label>
                  <input
                    type="date"
                    value={formData.lastDonationDate}
                    onChange={(e) => setFormData({ ...formData, lastDonationDate: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  />
                </div>
              </div>

              <div className="diu-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="diu-bt sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="diu-bt p sm"
                >
                  {submitting ? "Saving..." : isEditMode ? "Save Changes" : "Register Donor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
