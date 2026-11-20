import React from "react";
import { DoorOpen } from "lucide-react";

interface RoomChipProps {
  room: string;
  className?: string;
}

export function RoomChip({ room, className = "" }: RoomChipProps) {
  if (!room) return null;
  return (
    <span className={`rm2 ${className}`}>
      <DoorOpen className="i" strokeWidth={1.7} />
      <span>{room}</span>
    </span>
  );
}
