import React from "react";
import {
  Image as ImageIcon,
  FileImage,
  FileText,
  Code2,
  Code,
  FileCode,
  LayoutGrid,
  Wrench,
  Heart,
  Bug,
  Cpu,
  Users,
  HandHeart,
  Mail,
  Lock,
  ShieldCheck,
  Cookie,
  Scale,
  Megaphone,
  Calendar,
  CalendarClock,
  Building2,
  MapPin,
  GraduationCap,
  BookOpen,
  Sparkles,
  Compass,
  Info,
  Bookmark,
  FileCheck,
  File,
  Settings,
  Globe,
  ExternalLink,
  Link as LinkIcon,
  HelpCircle,
  Activity,
  CheckSquare,
  Phone,
  Shield,
  Star,
  Award,
  Zap,
  Coffee,
  Music,
  Camera,
  ShoppingCart,
  Calculator,
  Terminal,
} from "lucide-react";
import {
  FaGithub,
  FaTwitter,
  FaLinkedin,
  FaYoutube,
  FaFacebook,
  FaInstagram,
  FaDiscord,
  FaTelegram,
  FaSlack,
  FaTwitch,
  FaFigma,
} from "react-icons/fa";

export const FOOTER_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  // Tools & Dev
  Image: ImageIcon,
  ImageIcon: ImageIcon,
  FileImage,
  FileText,
  Code2,
  Code,
  FileCode,
  LayoutGrid,
  Wrench,
  Terminal,
  Calculator,

  // Resources & Tech
  Heart,
  Bug,
  Cpu,
  Users,
  HandHeart,
  Sparkles,
  Activity,
  Zap,
  Star,
  Award,
  Compass,
  Bookmark,
  CheckSquare,

  // Company, Legal & Contact
  Mail,
  Phone,
  Lock,
  ShieldCheck,
  Shield,
  Cookie,
  Scale,
  Megaphone,
  Info,
  HelpCircle,
  FileCheck,
  File,
  Settings,

  // University & Campus
  Calendar,
  CalendarClock,
  Building2,
  MapPin,
  GraduationCap,
  BookOpen,
  Coffee,
  Music,
  Camera,
  ShoppingCart,

  // Links & General
  Globe,
  ExternalLink,
  Link: LinkIcon,

  // Social Brands
  Github: FaGithub,
  GitHub: FaGithub,
  Twitter: FaTwitter,
  Linkedin: FaLinkedin,
  LinkedIn: FaLinkedin,
  Youtube: FaYoutube,
  YouTube: FaYoutube,
  Facebook: FaFacebook,
  Instagram: FaInstagram,
  Discord: FaDiscord,
  Telegram: FaTelegram,
  Slack: FaSlack,
  Twitch: FaTwitch,
  Figma: FaFigma,
};

export const FOOTER_ICON_CATEGORIES = [
  {
    category: "Tools & Code",
    icons: ["Image", "FileText", "Code2", "FileCode", "LayoutGrid", "Wrench", "Terminal", "Calculator"],
  },
  {
    category: "Resources & Community",
    icons: ["Heart", "Bug", "Cpu", "Users", "HandHeart", "Sparkles", "Activity", "Zap", "Star", "Award"],
  },
  {
    category: "Company & Legal",
    icons: ["Mail", "Phone", "Lock", "ShieldCheck", "Cookie", "Scale", "Megaphone", "Info", "HelpCircle"],
  },
  {
    category: "Social Brands",
    icons: ["Github", "Twitter", "Linkedin", "Youtube", "Facebook", "Instagram", "Discord", "Telegram"],
  },
  {
    category: "Campus & Navigation",
    icons: ["CalendarClock", "Building2", "MapPin", "GraduationCap", "BookOpen", "Globe", "ExternalLink"],
  },
];

export function FooterIcon({ name, className = "h-4 w-4" }: { name?: string; className?: string }) {
  if (!name) {
    return <ExternalLink className={className} />;
  }

  // Lookup normalized name
  const match = FOOTER_ICON_MAP[name] || FOOTER_ICON_MAP[name.trim()] || FOOTER_ICON_MAP[name.toLowerCase()] || Object.entries(FOOTER_ICON_MAP).find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1];

  if (match) {
    const Component = match;
    return <Component className={className} />;
  }

  return <ExternalLink className={className} />;
}
