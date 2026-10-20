import React from "react";
import {
  Megaphone,
  MessageSquare,
  HeartPulse,
  Bot,
  Hash,
  Users,
  HelpCircle,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  Code,
  Flame,
  Compass,
  Coffee,
  Radio,
  Layers,
  Sparkles,
  Droplet,
  LucideIcon,
} from "lucide-react";

export interface AvailableTopicIcon {
  id: string;
  name: string;
  icon: LucideIcon;
  colorClass: string;
  bgClass: string;
}

export const TOPIC_SVG_ICONS: AvailableTopicIcon[] = [
  { id: "MessageSquare", name: "Chat", icon: MessageSquare, colorClass: "text-[#2ea6ff]", bgClass: "bg-[#2ea6ff]/15" },
  { id: "HeartPulse", name: "Blood", icon: HeartPulse, colorClass: "text-rose-500", bgClass: "bg-rose-500/15" },
  { id: "Megaphone", name: "Notice", icon: Megaphone, colorClass: "text-amber-400", bgClass: "bg-amber-400/15" },
  { id: "Bot", name: "Bot / Update", icon: Bot, colorClass: "text-cyan-400", bgClass: "bg-cyan-400/15" },
  { id: "Hash", name: "General", icon: Hash, colorClass: "text-emerald-400", bgClass: "bg-emerald-400/15" },
  { id: "Users", name: "Collab", icon: Users, colorClass: "text-purple-400", bgClass: "bg-purple-400/15" },
  { id: "HelpCircle", name: "Feedback", icon: HelpCircle, colorClass: "text-yellow-400", bgClass: "bg-yellow-400/15" },
  { id: "ShieldCheck", name: "CR Role", icon: ShieldCheck, colorClass: "text-indigo-400", bgClass: "bg-indigo-400/15" },
  { id: "GraduationCap", name: "Academic", icon: GraduationCap, colorClass: "text-sky-400", bgClass: "bg-sky-400/15" },
  { id: "BookOpen", name: "Routine", icon: BookOpen, colorClass: "text-blue-400", bgClass: "bg-blue-400/15" },
  { id: "Code", name: "Dev / Tech", icon: Code, colorClass: "text-teal-400", bgClass: "bg-teal-400/15" },
  { id: "Flame", name: "Popular", icon: Flame, colorClass: "text-orange-400", bgClass: "bg-orange-400/15" },
  { id: "Compass", name: "Explore", icon: Compass, colorClass: "text-fuchsia-400", bgClass: "bg-fuchsia-400/15" },
  { id: "Coffee", name: "Hangout", icon: Coffee, colorClass: "text-amber-600", bgClass: "bg-amber-600/15" },
  { id: "Radio", name: "Broadcast", icon: Radio, colorClass: "text-pink-400", bgClass: "bg-pink-400/15" },
  { id: "Sparkles", name: "Special", icon: Sparkles, colorClass: "text-emerald-300", bgClass: "bg-emerald-300/15" },
];

export function getTopicIconDef(raw: string | undefined): AvailableTopicIcon {
  if (!raw) return TOPIC_SVG_ICONS[0];

  // Map legacy emojis or names to modern SVG icons
  switch (raw) {
    case "📢":
    case "Megaphone":
    case "announcement":
      return TOPIC_SVG_ICONS.find((i) => i.id === "Megaphone") || TOPIC_SVG_ICONS[2];

    case "💬":
    case "MessageSquare":
    case "main-chat":
      return TOPIC_SVG_ICONS.find((i) => i.id === "MessageSquare") || TOPIC_SVG_ICONS[0];

    case "🩸":
    case "💉":
    case "🏥":
    case "HeartPulse":
    case "Droplet":
    case "blood-donate":
      return TOPIC_SVG_ICONS.find((i) => i.id === "HeartPulse") || TOPIC_SVG_ICONS[1];

    case "🤖":
    case "Bot":
    case "Sparkles":
    case "updates":
      return TOPIC_SVG_ICONS.find((i) => i.id === "Bot") || TOPIC_SVG_ICONS[3];

    case "#":
    case "Hash":
    case "general":
      return TOPIC_SVG_ICONS.find((i) => i.id === "Hash") || TOPIC_SVG_ICONS[4];

    case "🎙":
    case "Users":
    case "collaboration":
      return TOPIC_SVG_ICONS.find((i) => i.id === "Users") || TOPIC_SVG_ICONS[5];

    case "🗳":
    case "HelpCircle":
    case "feedback":
      return TOPIC_SVG_ICONS.find((i) => i.id === "HelpCircle") || TOPIC_SVG_ICONS[6];

    case "👮":
    case "ShieldCheck":
    case "cr-requests":
      return TOPIC_SVG_ICONS.find((i) => i.id === "ShieldCheck") || TOPIC_SVG_ICONS[7];

    default: {
      const match = TOPIC_SVG_ICONS.find((i) => i.id.toLowerCase() === raw.toLowerCase());
      return match || TOPIC_SVG_ICONS[0];
    }
  }
}

interface TopicSvgIconProps {
  icon: string | undefined;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function TopicSvgIcon({ icon, className = "", size = "md" }: TopicSvgIconProps) {
  const iconDef = getTopicIconDef(icon);
  const IconComponent = iconDef.icon;

  const sizeClass = size === "sm" ? "w-4 h-4" : size === "lg" ? "w-6 h-6" : "w-5 h-5";

  return <IconComponent className={`${sizeClass} ${iconDef.colorClass} ${className} shrink-0`} />;
}
