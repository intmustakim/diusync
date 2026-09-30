import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useFacultyImage } from "@/hooks/use-faculty-image";
import { User } from "lucide-react";
import type { Teacher } from "@/lib/types";

interface FacultyAvatarProps {
  teacher: Partial<Teacher>;
  className?: string;
  fallbackClassName?: string;
  iconClassName?: string;
}

export function FacultyAvatar({ teacher, className, fallbackClassName, iconClassName }: FacultyAvatarProps) {
  const { imageUrl, loading } = useFacultyImage(
    teacher.id,
    teacher.department || "swe",
    teacher.name,
    teacher.designation
  );

  return (
    <Avatar className={className}>
      <AvatarImage 
        src={teacher.imageUrl || imageUrl || undefined} 
        alt={teacher.name || "Faculty Member"} 
        className={`object-cover ${loading ? 'animate-pulse bg-muted' : ''}`} 
      />
      <AvatarFallback className={fallbackClassName}>
        {teacher.initial || <User className={iconClassName} />}
      </AvatarFallback>
    </Avatar>
  );
}
