"use client";

import { motion } from "framer-motion";
import { ChevronDown, X, Phone, Mail } from "lucide-react";
import type { Teacher } from "@/lib/types";

interface TeacherProfilePopupProps {
  teacherInitials: string;
  departmentId?: string;
  colorClass?: string;
  teachers: Teacher[];
  onClose: () => void;
}

export function TeacherProfilePopup({ teacherInitials, departmentId, colorClass = "from-purple-500 to-indigo-600", teachers, onClose }: TeacherProfilePopupProps) {
  // Find the teacher by initials and department first
  let teacher = departmentId 
    ? teachers.find(
        (t) => t.initial?.toLowerCase() === teacherInitials?.toLowerCase() && t.department?.toLowerCase() === departmentId.toLowerCase()
      )
    : undefined;

  // Fallback to just matching initials if no department match
  if (!teacher) {
    teacher = teachers.find(
      (t) => t.initial?.toLowerCase() === teacherInitials?.toLowerCase()
    );
  }

  const name = teacher?.name || "Unknown Teacher";
  const designation = teacher?.designation || "Lecturer";
  const phone = teacher?.number || "Not available";
  const email = teacher?.email || "Not available";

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
        className={`relative w-full max-w-sm bg-gradient-to-br ${colorClass} rounded-[32px] p-5 shadow-2xl overflow-hidden font-sans text-white border border-white/20`}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center shadow-inner border border-white/30 backdrop-blur-md">
              <span className="text-xl font-bold text-white drop-shadow-md">
                {teacherInitials.toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="font-bold text-lg leading-tight drop-shadow-md">{name}</h2>
              <p className="text-white/80 text-xs font-bold tracking-wide uppercase drop-shadow-sm">{designation}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center hover:bg-black/20 transition-colors backdrop-blur-md border border-white/10"
            >
              <ChevronDown className="w-5 h-5 text-white" />
            </button>
            <button 
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center hover:bg-black/20 transition-colors backdrop-blur-md border border-white/10"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="space-y-3 mb-6">
          {/* Phone */}
          <div className="bg-black/10 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex items-center gap-4">
            <Phone className="w-5 h-5 text-white/90" />
            <div>
              <p className="text-[11px] font-bold text-white/60 mb-0.5 uppercase tracking-wide">Phone</p>
              <p className="text-sm font-black text-white">{phone}</p>
            </div>
          </div>
          
          {/* Email */}
          <div className="bg-black/10 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex items-center gap-4">
            <Mail className="w-5 h-5 text-white/90" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-white/60 mb-0.5 uppercase tracking-wide">Email</p>
              <p className="text-sm font-black text-white truncate">{email}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => phone !== "Not available" && (window.location.href = `tel:${phone}`)}
            className="flex-1 bg-white hover:bg-white/90 text-black py-3.5 rounded-2xl font-black text-sm transition-colors shadow-lg"
          >
            Call
          </button>
          <button 
            onClick={() => email !== "Not available" && (window.location.href = `mailto:${email}`)}
            className="flex-1 bg-black/20 hover:bg-black/30 backdrop-blur-md border border-white/20 text-white py-3.5 rounded-2xl font-black text-sm transition-colors shadow-lg"
          >
            Email
          </button>
        </div>
      </motion.div>
    </div>
  );
}
