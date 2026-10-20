"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, HeartHandshake, Phone, Hospital, Calendar, Clock, Activity, Droplets } from "lucide-react";
import { CommunityBloodRequest } from "@/lib/community-types";
import { toast } from "sonner";

interface CommunityBloodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CommunityBloodRequest) => Promise<boolean>;
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export function CommunityBloodModal({ isOpen, onClose, onSubmit }: CommunityBloodModalProps) {
  const [formData, setFormData] = useState<CommunityBloodRequest>({
    patientIssue: "",
    bloodGroup: "O+",
    quantity: "১ ব্যাগ",
    hemoglobin: "",
    donationTime: "যেকোনো সময়",
    donationDate: "জরুরি / আজকে",
    hospital: "",
    contact: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.patientIssue.trim()) {
      toast.error("রোগীর সমস্যা উল্লেখ করুন");
      return;
    }
    if (!formData.hospital.trim()) {
      toast.error("হাসপাতালের নাম ও লোকেশন দিন");
      return;
    }
    if (!formData.contact.trim()) {
      toast.error("যোগাযোগের জন্য ফোন নম্বর দিন");
      return;
    }

    setIsSubmitting(true);
    const success = await onSubmit(formData);
    setIsSubmitting(false);

    if (success) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-lg bg-card border border-border/60 rounded-3xl shadow-lift p-6 text-foreground max-h-[92vh] overflow-y-auto custom-scrollbar"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-border/40">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground leading-tight flex items-center gap-1.5">
                  <span>🚨 জরুরি রক্ত রিকোয়েস্ট</span>
                </h3>
                <p className="text-[11px] text-muted-foreground leading-tight font-medium mt-0.5">
                  কমিউনিটিতে প্রচার ও ম্যাচিং ডোনারদের নোটিফাই করুন
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/60 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 pt-4 text-xs">
            {/* Blood Group Select & Quantity */}
            <div>
              <label className="text-foreground font-semibold block mb-2 flex items-center gap-1.5">
                <Droplets className="h-4 w-4 text-rose-500" />
                <span>🩸 রক্তের গ্রুপ নির্বাচন করুন *</span>
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {BLOOD_GROUPS.map((bg) => {
                  const isSelected = formData.bloodGroup === bg;
                  return (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setFormData({ ...formData, bloodGroup: bg })}
                      className={`py-2 px-1 rounded-xl text-xs font-bold transition-all text-center border cursor-pointer ${
                        isSelected
                          ? "bg-gradient-to-br from-red-600 to-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/30 ring-2 ring-rose-400/40 scale-105"
                          : "bg-muted/50 hover:bg-muted text-foreground border-border/50 hover:border-rose-500/30"
                      }`}
                    >
                      {bg}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Patient Issue */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-foreground font-semibold block mb-1">
                  <span>🧪 রক্তের পরিমাণ</span>
                </label>
                <input
                  type="text"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="যেমন: ১ ব্যাগ, ২ ব্যাগ"
                  className="w-full bg-muted/50 text-foreground px-3.5 py-2.5 rounded-2xl border border-border/50 outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500/50 transition-all"
                />
              </div>

              <div>
                <label className="text-foreground font-semibold block mb-1 flex items-center gap-1">
                  <Activity className="h-3.5 w-3.5 text-rose-500" />
                  <span>🤕 রোগীর সমস্যা *</span>
                </label>
                <input
                  type="text"
                  value={formData.patientIssue}
                  onChange={(e) => setFormData({ ...formData, patientIssue: e.target.value })}
                  placeholder="যেমন: সার্জারি, ডেঙ্গু, ডেলিভারি"
                  className="w-full bg-muted/50 text-foreground px-3.5 py-2.5 rounded-2xl border border-border/50 outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500/50 transition-all"
                />
              </div>
            </div>

            {/* Hemoglobin & Donation Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-foreground font-semibold block mb-1">
                  <span>💊 হিমোগ্লোবিন / প্লাটিলেট</span>
                </label>
                <input
                  type="text"
                  value={formData.hemoglobin}
                  onChange={(e) => setFormData({ ...formData, hemoglobin: e.target.value })}
                  placeholder="যেমন: ৭.২ gm/dL"
                  className="w-full bg-muted/50 text-foreground px-3.5 py-2.5 rounded-2xl border border-border/50 outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500/50 transition-all"
                />
              </div>

              <div>
                <label className="text-foreground font-semibold block mb-1 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                  <span>⏰ রক্তদানের সময়</span>
                </label>
                <input
                  type="text"
                  value={formData.donationTime}
                  onChange={(e) => setFormData({ ...formData, donationTime: e.target.value })}
                  placeholder="যেমন: সকাল ১০:০০ টা / জরুরি"
                  className="w-full bg-muted/50 text-foreground px-3.5 py-2.5 rounded-2xl border border-border/50 outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500/50 transition-all"
                />
              </div>
            </div>

            {/* Date & Hospital */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-foreground font-semibold block mb-1 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-blue-500" />
                  <span>📆 রক্তদানের তারিখ</span>
                </label>
                <input
                  type="text"
                  value={formData.donationDate}
                  onChange={(e) => setFormData({ ...formData, donationDate: e.target.value })}
                  placeholder="যেমন: আজকের মধ্যে / ২০ অক্টোবর"
                  className="w-full bg-muted/50 text-foreground px-3.5 py-2.5 rounded-2xl border border-border/50 outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500/50 transition-all"
                />
              </div>

              <div>
                <label className="text-foreground font-semibold block mb-1 flex items-center gap-1">
                  <Hospital className="h-3.5 w-3.5 text-rose-500" />
                  <span>🏥 হাসপাতালের নাম ও স্থান *</span>
                </label>
                <input
                  type="text"
                  value={formData.hospital}
                  onChange={(e) => setFormData({ ...formData, hospital: e.target.value })}
                  placeholder="যেমন: এনাম মেডিকেল, সাভার"
                  className="w-full bg-muted/50 text-foreground px-3.5 py-2.5 rounded-2xl border border-border/50 outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500/50 transition-all"
                />
              </div>
            </div>

            {/* Contact Number */}
            <div>
              <label className="text-foreground font-semibold block mb-1 flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-emerald-500" />
                <span>📞 যোগাযোগ (মোবাইল নম্বর) *</span>
              </label>
              <input
                type="text"
                value={formData.contact}
                onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                placeholder="যেমন: 017xxxxxxxx, 018xxxxxxxx"
                className="w-full bg-muted/50 text-foreground px-3.5 py-2.5 rounded-2xl border border-border/50 outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/50 transition-all font-semibold"
              />
            </div>

            {/* Info notice */}
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed font-medium">
              🔔 <strong>স্বয়ংক্রিয় সহায়তা:</strong> আবেদন সাবমিট করার সাথে সাথে DIU Sync Bot আমাদের ডেটাবেজ চেক করে ম্যাচিং ডোনারদের তালিকা <strong>শুধুমাত্র আপনার চ্যাটে</strong> পাঠাবে এবং সকল সাবস্ক্রাইবারদের কাছে Firebase পুশ নোটিফিকেশন যাবে।
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted/60 transition-colors cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 text-xs font-bold text-white rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 transition-all shadow-md shadow-rose-900/30 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer active:scale-95"
              >
                <span>{isSubmitting ? "পোস্ট হচ্ছে..." : "জরুরি রক্ত রিকোয়েস্ট পাঠান 🩸"}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
