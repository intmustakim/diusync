import { useState } from "react";
import { Teacher } from "@/lib/types";
import { Edit2, Mail, Phone, Building } from "lucide-react";
import EditProfileModal from "./EditProfileModal";
import { normalizeMediaUrl } from "@/lib/utils";

export default function FacultyProfileCard({ faculty }: { faculty: Teacher }) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  return (
    <>
      <div className="bg-card border border-border rounded-[18px] p-6 shadow-xs relative overflow-hidden">
        <div className="flex justify-between items-start mb-6">
          <div className="w-20 h-20 rounded-[12px] overflow-hidden bg-secondary border border-border shrink-0">
            {faculty.imageUrl ? (
              <img 
                src={normalizeMediaUrl(faculty.imageUrl)} 
                alt={faculty.name} 
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-foreground font-display font-bold text-2xl">
                {faculty.initial}
              </div>
            )}
          </div>
          <button 
            onClick={() => setIsEditModalOpen(true)}
            className="p-2 bg-secondary text-foreground rounded-[8px] border border-border hover:bg-secondary/80 transition-colors cursor-pointer"
            title="Edit Profile"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1 mb-6">
          <h2 className="text-xl font-display font-bold text-foreground">{faculty.name}</h2>
          <p className="text-sm font-medium text-muted-foreground">{faculty.designation || "Faculty Member"}</p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <div className="w-8 h-8 rounded-[8px] bg-secondary border border-border flex items-center justify-center shrink-0">
              <span className="font-mono font-bold text-xs text-foreground">{faculty.initial}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-mono font-semibold text-muted-foreground uppercase tracking-wider">Initial</p>
              <p className="truncate text-foreground font-medium">{faculty.initial}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <div className="w-8 h-8 rounded-[8px] bg-secondary border border-border flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4 text-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-mono font-semibold text-muted-foreground uppercase tracking-wider">Email</p>
              <p className="truncate text-foreground">{faculty.email || "Not provided"}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <div className="w-8 h-8 rounded-[8px] bg-secondary border border-border flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4 text-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-mono font-semibold text-muted-foreground uppercase tracking-wider">Phone</p>
              <p className="truncate text-foreground">{faculty.number || "Not provided"}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <div className="w-8 h-8 rounded-[8px] bg-secondary border border-border flex items-center justify-center shrink-0">
              <Building className="w-4 h-4 text-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-mono font-semibold text-muted-foreground uppercase tracking-wider">Department</p>
              <p className="truncate text-foreground">{faculty.department ? faculty.department.toUpperCase() : "SWE"}</p>
            </div>
          </div>
        </div>
      </div>

      <EditProfileModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        faculty={faculty} 
      />
    </>
  );
}
