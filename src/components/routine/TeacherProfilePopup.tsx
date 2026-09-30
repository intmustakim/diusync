"use client";

import { motion } from "framer-motion";
import { X, Phone, Mail, User } from "lucide-react";
import type { Teacher } from "@/lib/types";

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useFacultyImage } from "@/hooks/use-faculty-image";

interface TeacherProfilePopupProps {
  teacherInitials: string;
  departmentId?: string;
  colorClass?: string; // Kept for prop compatibility but unused in UI
  teachers: Teacher[];
  onClose: () => void;
}

export function TeacherProfilePopup({ teacherInitials, departmentId, teachers, onClose }: TeacherProfilePopupProps) {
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
  const dept = teacher?.department || departmentId || "swe";

  const { imageUrl, loading } = useFacultyImage(
    teacher?.id,
    dept,
    name,
    designation
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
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
        className="relative w-full max-w-sm bg-card rounded-[32px] p-5 shadow-2xl overflow-hidden font-sans border border-border/40"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <Avatar className="h-14 w-14 border border-border">
              <AvatarImage 
                src={teacher?.imageUrl || imageUrl || undefined} 
                alt={name} 
                className={`object-cover ${loading ? 'animate-pulse bg-muted' : ''}`} 
              />
              <AvatarFallback className="bg-primary/10 text-xl font-bold text-primary">
                {teacherInitials.toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="font-bold text-lg leading-tight text-card-foreground">{name}</h2>
              <p className="text-muted-foreground text-xs font-bold tracking-wide uppercase mt-0.5">{designation}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors border border-border/40"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="space-y-3 mb-6">
          {/* Phone */}
          <div className="bg-secondary/30 border border-border/40 rounded-2xl p-4 flex items-center gap-4">
            <Phone className="w-5 h-5 text-primary" />
            <div>
              <p className="text-[11px] font-bold text-muted-foreground mb-0.5 uppercase tracking-wide">Phone</p>
              <p className="text-sm font-black text-card-foreground">{phone}</p>
            </div>
          </div>
          
          {/* Email */}
          <div className="bg-secondary/30 border border-border/40 rounded-2xl p-4 flex items-center gap-4">
            <Mail className="w-5 h-5 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-muted-foreground mb-0.5 uppercase tracking-wide">Email</p>
              <p className="text-sm font-black text-card-foreground truncate">{email}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => phone !== "Not available" && (window.location.href = `tel:${phone}`)}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground py-3.5 rounded-2xl font-black text-sm transition-colors shadow-sm"
          >
            Call
          </button>
          <button 
            onClick={() => email !== "Not available" && (window.location.href = `mailto:${email}`)}
            className="flex-1 bg-secondary hover:bg-secondary/80 border border-border/40 text-secondary-foreground py-3.5 rounded-2xl font-black text-sm transition-colors shadow-sm"
          >
            Email
          </button>
        </div>
      </motion.div>
    </div>
  );
}
