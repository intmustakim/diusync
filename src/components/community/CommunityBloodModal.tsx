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
          className="w-full max-w-lg bg-white dark:bg-[#17212b] border border-rose-500/40 rounded-2xl shadow-2xl p-5 text-gray-900 dark:text-white max-h-[92vh] overflow-y-auto custom-scrollbar"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-[#242f3d]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-600 dark:text-rose-400">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white leading-tight flex items-center gap-1.5">
                  <span>🚨 জরুরি রক্ত রিকোয়েস্ট</span>
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-[#708499] leading-tight font-medium">
                  কমিউনিটিতে প্রচার ও ম্যাচিং ডোনারদের নোটিফাই করুন
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 dark:text-[#708499] dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 pt-4 text-xs">
            {/* Blood Group Select & Quantity */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1 flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5 text-rose-500" />
                  <span>🩸 রক্তের গ্রুপ *</span>
                </label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white font-bold text-sm px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-rose-500"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1">
                  <span>🧪 রক্তের পরিমাণ</span>
                </label>
                <input
                  type="text"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="যেমন: ১ ব্যাগ, ২ ব্যাগ"
                  className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            {/* Patient Issue */}
            <div>
              <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1 flex items-center gap-1">
                <Activity className="h-3.5 w-3.5 text-rose-500" />
                <span>🤕 রোগীর সমস্যা *</span>
              </label>
              <input
                type="text"
                value={formData.patientIssue}
                onChange={(e) => setFormData({ ...formData, patientIssue: e.target.value })}
                placeholder="যেমন: সার্জারি, ডেঙ্গু, থ্যালাসেমিয়া, ডেলিভারি"
                className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-rose-500"
              />
            </div>

            {/* Hemoglobin & Donation Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1">
                  <span>💊 হিমোগ্লোবিন / প্লাটিলেট</span>
                </label>
                <input
                  type="text"
                  value={formData.hemoglobin}
                  onChange={(e) => setFormData({ ...formData, hemoglobin: e.target.value })}
                  placeholder="যেমন: ৭.২ gm/dL"
                  className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                  <span>⏰ রক্তদানের সময়</span>
                </label>
                <input
                  type="text"
                  value={formData.donationTime}
                  onChange={(e) => setFormData({ ...formData, donationTime: e.target.value })}
                  placeholder="যেমন: সকাল ১০:০০ টা / জরুরি"
                  className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            {/* Date & Hospital */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-blue-500" />
                  <span>📆 রক্তদানের তারিখ</span>
                </label>
                <input
                  type="text"
                  value={formData.donationDate}
                  onChange={(e) => setFormData({ ...formData, donationDate: e.target.value })}
                  placeholder="যেমন: আজকের মধ্যে / ২০ অক্টোবর"
                  className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1 flex items-center gap-1">
                  <Hospital className="h-3.5 w-3.5 text-rose-500" />
                  <span>🏥 হাসপাতালের নাম ও স্থান *</span>
                </label>
                <input
                  type="text"
                  value={formData.hospital}
                  onChange={(e) => setFormData({ ...formData, hospital: e.target.value })}
                  placeholder="যেমন: এনাম মেডিকেল, সাভার"
                  className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            {/* Contact Number */}
            <div>
              <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1 flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-emerald-500" />
                <span>📞 যোগাযোগ (মোবাইল নম্বর) *</span>
              </label>
              <input
                type="text"
                value={formData.contact}
                onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                placeholder="যেমন: 017xxxxxxxx, 018xxxxxxxx"
                className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-emerald-500 font-semibold"
              />
            </div>

            {/* Info notice */}
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed font-medium">
              🔔 <strong>স্বয়ংক্রিয় সহায়তা:</strong> রিকোয়েস্ট সাবমিট করার সাথে সাথে DIU Sync Bot আমাদের ডেটাবেজ চেক করে ম্যাচিং ডোনারদের লিস্ট <strong>শুধুমাত্র আপনার চ্যাটে</strong> পাঠাবে এবং সকল সাবস্ক্রাইবারদের কাছে পুশ নোটিফিকেশন যাবে।
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-[#708499] hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-bold text-white rounded-xl bg-rose-600 hover:bg-rose-500 transition-all shadow-md shadow-rose-900/30 flex items-center gap-1.5 disabled:opacity-50"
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
