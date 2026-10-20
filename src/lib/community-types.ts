export interface CommunityTopic {
  id: string;
  title: string;
  icon: string;
  description?: string;
  isLocked?: boolean;
  isPinned?: boolean;
  createdAt: number;
  lastMessage?: string;
  lastMessageTime?: number;
  order: number;
}

export interface CommunityMessage {
  id: string;
  topicId: string;
  text: string;
  imageUrl?: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhoto?: string | null;
  createdAt: number;
  isFaculty?: boolean;
  replyTo?: {
    id: string;
    text: string;
    userName: string;
  };
}

export interface CommunityMember {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string | null;
  isFaculty?: boolean;
  lastSeen: number;
}

/**
 * Validates if an email address belongs to DIU:
 * - @diu.edu.bd (Students & University Accounts)
 * - @daffodilvarsity.edu.bd (Faculty & Teachers)
 */
export function isDiuEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  return lower.endsWith("@diu.edu.bd") || lower.endsWith("@daffodilvarsity.edu.bd");
}

export function isFacultyEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith("@daffodilvarsity.edu.bd");
}

export const DEFAULT_TOPICS: CommunityTopic[] = [
  {
    id: "announcement",
    title: "Announcement",
    icon: "📢",
    description: "Official notifications and campus updates",
    isLocked: true,
    isPinned: true,
    createdAt: 1727827200000,
    lastMessage: "MUSTAKIM closed the topic",
    order: 1,
  },
  {
    id: "main-chat",
    title: "Main Chat",
    icon: "💬",
    description: "General discussions, campus queries, and open talks",
    isLocked: false,
    isPinned: true,
    createdAt: 1727827200000,
    lastMessage: "The topic '💬 Main Chat' was created",
    order: 2,
  },
  {
    id: "updates",
    title: "Update Notification",
    icon: "🤖",
    description: "DIU Sync releases, parser & routine updates",
    isLocked: true,
    isPinned: false,
    createdAt: 1728432000000,
    lastMessage: "DIU Sync – Routine V5 Updated! All sections live.",
    order: 3,
  },
  {
    id: "general",
    title: "General",
    icon: "#",
    description: "Student hangouts, sports, tech, and daily life",
    isLocked: false,
    isPinned: false,
    createdAt: 1727913600000,
    lastMessage: "Fahim Faysal Khan joined the group",
    order: 4,
  },
  {
    id: "collaboration",
    title: "Collaboration and Promotion",
    icon: "🎙",
    description: "Team recruitment, hackathons, club promos & projects",
    isLocked: false,
    isPinned: false,
    createdAt: 1727827200000,
    lastMessage: "The topic '🎙 Collaboration and Promotion' was created",
    order: 5,
  },
  {
    id: "feedback",
    title: "Feedback and Reviews",
    icon: "🗳",
    description: "Suggestions, bug reports, and ideas for DIU Sync",
    isLocked: false,
    isPinned: false,
    createdAt: 1727827200000,
    lastMessage: "The topic '🗳 Feedback and Reviews' was created",
    order: 6,
  },
  {
    id: "cr-requests",
    title: "CR Role Request",
    icon: "👮",
    description: "Class representative verification and role requests",
    isLocked: false,
    isPinned: false,
    createdAt: 1727827200000,
    lastMessage: "The topic '👮 CR Role Request' was created",
    order: 7,
  },
];
