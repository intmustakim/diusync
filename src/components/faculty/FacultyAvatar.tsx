import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useFacultyImage } from "@/hooks/use-faculty-image";
import { User } from "lucide-react";
import type { Teacher } from "@/lib/types";
import { normalizeMediaUrl } from "@/lib/utils";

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

  const resolvedUrl = normalizeMediaUrl(teacher.imageUrl || imageUrl) || undefined;

  return (
    <Avatar className={className}>
      <AvatarImage 
        src={resolvedUrl} 
        alt={teacher.name || "Faculty Member"} 
        className={`object-cover ${loading ? 'animate-pulse bg-muted' : ''}`} 
      />
      <AvatarFallback className={fallbackClassName}>
        {teacher.initial || <User className={iconClassName} />}
      </AvatarFallback>
    </Avatar>
  );
}
