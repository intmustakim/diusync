import { useState } from "react";
import { Teacher } from "@/lib/types";
import { Edit2, Mail, Phone, Building } from "lucide-react";
import EditProfileModal from "./EditProfileModal";

export default function FacultyProfileCard({ faculty }: { faculty: Teacher }) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  return (
    <>
      <div className="bg-card border border-border/40 rounded-[24px] p-6 shadow-sm relative overflow-hidden">
        {/* Background gradient blur */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-bl-full blur-3xl -z-10" />

        <div className="flex justify-between items-start mb-6">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-primary/10 border-2 border-primary/20 shrink-0">
            {faculty.imageUrl ? (
              <img 
                src={faculty.imageUrl} 
                alt={faculty.name} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-primary font-bold text-2xl">
                {faculty.initial}
              </div>
            )}
          </div>
          <button 
            onClick={() => setIsEditModalOpen(true)}
            className="p-2 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-primary-foreground transition-colors"
            title="Edit Profile"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1 mb-6">
          <h2 className="text-xl font-bold text-foreground">{faculty.name}</h2>
          <p className="text-sm font-medium text-primary">{faculty.designation || "Faculty Member"}</p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center shrink-0">
              <span className="font-bold text-primary">{faculty.initial}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wider">Initial</p>
              <p className="truncate">{faculty.initial}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wider">Email</p>
              <p className="truncate">{faculty.email || "Not provided"}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wider">Phone</p>
              <p className="truncate">{faculty.number || "Not provided"}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center shrink-0">
              <Building className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground uppercase tracking-wider">Department</p>
              <p className="truncate">{faculty.department ? faculty.department.toUpperCase() : "SWE"}</p>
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
