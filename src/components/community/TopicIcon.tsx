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
  Bell,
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
  { id: "Bell", name: "DIU Notice", icon: Bell, colorClass: "text-amber-500", bgClass: "bg-gradient-to-br from-amber-500/20 to-yellow-500/5 border border-amber-500/30 shadow-xs" },
  { id: "MessageSquare", name: "Chat", icon: MessageSquare, colorClass: "text-primary", bgClass: "bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/25 shadow-xs" },
  { id: "HeartPulse", name: "Blood", icon: HeartPulse, colorClass: "text-rose-500", bgClass: "bg-gradient-to-br from-rose-500/20 to-red-500/5 border border-rose-500/30 shadow-xs" },
  { id: "Megaphone", name: "Notice", icon: Megaphone, colorClass: "text-amber-500", bgClass: "bg-gradient-to-br from-amber-500/20 to-yellow-500/5 border border-amber-500/30 shadow-xs" },
  { id: "Bot", name: "Bot / Update", icon: Bot, colorClass: "text-cyan-500", bgClass: "bg-gradient-to-br from-cyan-500/20 to-blue-500/5 border border-cyan-500/30 shadow-xs" },
  { id: "Hash", name: "General", icon: Hash, colorClass: "text-emerald-500", bgClass: "bg-gradient-to-br from-emerald-500/20 to-teal-500/5 border border-emerald-500/30 shadow-xs" },
  { id: "Users", name: "Collab", icon: Users, colorClass: "text-purple-500", bgClass: "bg-gradient-to-br from-purple-500/20 to-indigo-500/5 border border-purple-500/30 shadow-xs" },
  { id: "HelpCircle", name: "Feedback", icon: HelpCircle, colorClass: "text-amber-400", bgClass: "bg-gradient-to-br from-amber-400/20 to-orange-500/5 border border-amber-400/30 shadow-xs" },
  { id: "ShieldCheck", name: "CR Role", icon: ShieldCheck, colorClass: "text-indigo-400", bgClass: "bg-gradient-to-br from-indigo-500/20 to-blue-500/5 border border-indigo-500/30 shadow-xs" },
  { id: "GraduationCap", name: "Academic", icon: GraduationCap, colorClass: "text-sky-500", bgClass: "bg-gradient-to-br from-sky-500/20 to-blue-500/5 border border-sky-500/30 shadow-xs" },
  { id: "BookOpen", name: "Routine", icon: BookOpen, colorClass: "text-blue-500", bgClass: "bg-gradient-to-br from-blue-500/20 to-indigo-500/5 border border-blue-500/30 shadow-xs" },
  { id: "Code", name: "Dev / Tech", icon: Code, colorClass: "text-teal-500", bgClass: "bg-gradient-to-br from-teal-500/20 to-emerald-500/5 border border-teal-500/30 shadow-xs" },
  { id: "Flame", name: "Popular", icon: Flame, colorClass: "text-orange-500", bgClass: "bg-gradient-to-br from-orange-500/20 to-amber-500/5 border border-orange-500/30 shadow-xs" },
  { id: "Compass", name: "Explore", icon: Compass, colorClass: "text-fuchsia-500", bgClass: "bg-gradient-to-br from-fuchsia-500/20 to-pink-500/5 border border-fuchsia-500/30 shadow-xs" },
  { id: "Coffee", name: "Hangout", icon: Coffee, colorClass: "text-amber-600", bgClass: "bg-gradient-to-br from-amber-600/20 to-yellow-600/5 border border-amber-600/30 shadow-xs" },
  { id: "Radio", name: "Broadcast", icon: Radio, colorClass: "text-pink-500", bgClass: "bg-gradient-to-br from-pink-500/20 to-rose-500/5 border border-pink-500/30 shadow-xs" },
  { id: "Sparkles", name: "Special", icon: Sparkles, colorClass: "text-emerald-400", bgClass: "bg-gradient-to-br from-emerald-400/20 to-teal-400/5 border border-emerald-400/30 shadow-xs" },
];

export function getTopicIconDef(raw: string | undefined): AvailableTopicIcon {
  if (!raw) return TOPIC_SVG_ICONS[0];

  // Map legacy emojis or names to modern SVG icons
  switch (raw) {
    case "🔔":
    case "Bell":
    case "diu-notice":
      return TOPIC_SVG_ICONS.find((i) => i.id === "Bell") || TOPIC_SVG_ICONS[0];

    case "📢":
    case "Megaphone":
    case "announcement":
      return TOPIC_SVG_ICONS.find((i) => i.id === "Megaphone") || TOPIC_SVG_ICONS[3];

    case "💬":
    case "MessageSquare":
    case "main-chat":
      return TOPIC_SVG_ICONS.find((i) => i.id === "MessageSquare") || TOPIC_SVG_ICONS[1];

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
