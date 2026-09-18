"use client";

import { motion } from "framer-motion";
import { ChevronDown, X, Phone, Mail, MapPin } from "lucide-react";
import type { Teacher } from "@/lib/types";

interface TeacherProfilePopupProps {
  teacherInitials: string;
  teachers: Teacher[];
  onClose: () => void;
}

export function TeacherProfilePopup({ teacherInitials, teachers, onClose }: TeacherProfilePopupProps) {
  // Find the teacher by initials, defaulting to a placeholder if not found
  const teacher = teachers.find(
    (t) => t.initial?.toLowerCase() === teacherInitials?.toLowerCase()
  );

  const name = teacher?.name || "Unknown Teacher";
  const designation = teacher?.designation || "Lecturer";
  const phone = teacher?.number || "Not available";
  const email = teacher?.email || "Not available";
  const room = "Not specified"; // According to screenshot it says "Not specified", and Teacher type doesn't have a room field usually for the profile popup, or we can use empty.

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Popup Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-sm bg-[#c38afc] rounded-[32px] p-5 shadow-2xl overflow-hidden font-sans"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-white/40 rounded-full flex items-center justify-center shadow-sm">
              <span className="text-xl font-bold text-[#4a1670]">
                {teacherInitials.toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-[#3c0c60] font-bold text-lg leading-tight">{name}</h2>
              <p className="text-[#592683] text-xs font-semibold">{designation}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              className="w-8 h-8 rounded-full bg-white/40 flex items-center justify-center text-[#4a1670] hover:bg-white/50 transition-colors"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
            <button 
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/40 flex items-center justify-center text-[#4a1670] hover:bg-white/50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="space-y-3 mb-6">
          {/* Phone */}
          <div className="bg-white/30 rounded-2xl p-4 flex items-center gap-4">
            <Phone className="w-5 h-5 text-[#3c0c60]" />
            <div>
              <p className="text-[11px] font-semibold text-[#592683] mb-0.5">Phone</p>
              <p className="text-sm font-bold text-[#3c0c60]">{phone}</p>
            </div>
          </div>
          
          {/* Email */}
          <div className="bg-white/30 rounded-2xl p-4 flex items-center gap-4">
            <Mail className="w-5 h-5 text-[#3c0c60]" />
            <div>
              <p className="text-[11px] font-semibold text-[#592683] mb-0.5">Email</p>
              <p className="text-sm font-bold text-[#3c0c60] break-all">{email}</p>
            </div>
          </div>

          {/* Room */}
          <div className="bg-white/30 rounded-2xl p-4 flex items-center gap-4">
            <MapPin className="w-5 h-5 text-[#3c0c60]" />
            <div>
              <p className="text-[11px] font-semibold text-[#592683] mb-0.5">Room</p>
              <p className="text-sm font-bold text-[#3c0c60]">{room}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => phone !== "Not available" && (window.location.href = `tel:${phone}`)}
            className="flex-1 bg-white/30 hover:bg-white/40 text-[#3c0c60] py-3.5 rounded-2xl font-bold text-sm transition-colors"
          >
            Call
          </button>
          <button 
            onClick={() => email !== "Not available" && (window.location.href = `mailto:${email}`)}
            className="flex-1 bg-white/30 hover:bg-white/40 text-[#3c0c60] py-3.5 rounded-2xl font-bold text-sm transition-colors"
          >
            Email
          </button>
        </div>
      </motion.div>
    </div>
  );
}
