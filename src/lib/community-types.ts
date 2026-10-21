export interface CommunityTopic {
  id: string;
  title: string;
  icon: string;
  description?: string;
  isLocked?: boolean;
  isPinned?: boolean;
  isPrivate?: boolean;
  createdAt: number;
  lastMessage?: string | null;
  lastMessageTime?: number | null;
  order: number;
  pinnedMessageId?: string | null;
  pinnedMessageText?: string | null;
  pinnedMessageAuthor?: string | null;
}

export interface CommunityPollOption {
  id: string;
  text: string;
  votes: string[]; // user IDs who voted
}

export interface CommunityPoll {
  question: string;
  options: CommunityPollOption[];
  creatorId: string;
  isClosed?: boolean;
}

export interface CommunityBloodRequest {
  patientIssue: string; // 🤕 রোগীর সমস্যাঃ
  bloodGroup: string;   // 🩸 রক্তের গ্রুপঃ
  quantity: string;     // 🧪 রক্তের পরিমাণঃ
  hemoglobin: string;   // 💊 হিমোগ্লোবিন/প্লাটিলেটঃ
  donationTime: string; // ⏰ রক্তদানের সময়ঃ
  donationDate: string; // 📆 রক্তদানের তারিখঃ
  hospital: string;     // 🏥 হাসপাতালের নামঃ
  contact: string;      // 📞 যোগাযোগঃ
}

export interface MatchedDonor {
  id: string;
  name: string;
  bloodGroup: string;
  phone: string;
  department?: string;
  batch?: string;
  lastDonationDate?: string;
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
  isAdmin?: boolean;
  replyTo?: {
    id: string;
    text: string;
    userName: string;
  };
  reactions?: Record<string, string[]>; // emoji -> array of user IDs
  isPinned?: boolean;
  poll?: CommunityPoll;
  bloodRequest?: CommunityBloodRequest;
  isSystemNotice?: boolean;
  noticeType?: "moderation" | "bot" | "info";
  targetUserId?: string; // If set, only this user (and admin) sees it (e.g. matched donor recommendations)
  botData?: {
    matchedDonors?: MatchedDonor[];
    bloodGroup?: string;
  };
  noticeData?: any;
  broadcastData?: any;
  isBot?: boolean;
}

export interface CommunityMember {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string | null;
  isFaculty?: boolean;
  isAdmin?: boolean;
  lastSeen: number;
}

export interface CommunityRestriction {
  userId: string;
  userEmail: string;
  userName: string;
  restrictedUntil: number; // timestamp in ms, or -1 for permanent ban
  restrictedBy: string;
  reason?: string;
  createdAt: number;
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

/**
 * Syncs and resolves user profile photo from Google Auth or email/name initials
 */
export function getUserAvatarUrl(
  photoURL?: string | null,
  email?: string | null,
  name?: string | null
): string {
  if (photoURL && photoURL.startsWith("http")) {
    return photoURL;
  }
  const seed = (name || email?.split("@")[0] || "User").trim();
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(seed)}&background=2b5278&color=ffffff&bold=true&size=128`;
}

export const DEFAULT_TOPICS: CommunityTopic[] = [
  {
    id: "diu-notice",
    title: "DIU Notice",
    icon: "Bell",
    description: "Live DIU official notices & DIU Sync campus broadcasts",
    isLocked: true,
    isPinned: true,
    createdAt: 1727827200000,
    order: 0,
  },
  {
    id: "announcement",
    title: "Announcement",
    icon: "Megaphone",
    description: "Official notifications and campus updates",
    isLocked: true,
    isPinned: true,
    createdAt: 1727827200000,
    order: 1,
  },
  {
    id: "main-chat",
    title: "Main Chat",
    icon: "MessageSquare",
    description: "General discussions, campus queries, and open talks",
    isLocked: false,
    isPinned: true,
    createdAt: 1727827200000,
    order: 2,
  },
  {
    id: "blood-donate",
    title: "Blood Donation",
    icon: "HeartPulse",
    description: "Emergency blood requests and donor support",
    isLocked: false,
    isPinned: true,
    createdAt: 1727827200000,
    order: 3,
  },
  {
    id: "updates",
    title: "Update Notification",
    icon: "Bot",
    description: "DIU Sync releases, parser & routine updates",
    isLocked: true,
    isPinned: false,
    createdAt: 1728432000000,
    order: 4,
  },
  {
    id: "general",
    title: "General",
    icon: "Hash",
    description: "Student hangouts, sports, tech, and daily life",
    isLocked: false,
    isPinned: false,
    createdAt: 1727913600000,
    order: 5,
  },
  {
    id: "collaboration",
    title: "Collaboration & Promotion",
    icon: "Users",
    description: "Team recruitment, hackathons, club promos & projects",
    isLocked: false,
    isPinned: false,
    createdAt: 1727827200000,
    order: 6,
  },
  {
    id: "feedback",
    title: "Feedback & Reviews",
    icon: "HelpCircle",
    description: "Suggestions, bug reports, and ideas for DIU Sync",
    isLocked: false,
    isPinned: false,
    createdAt: 1727827200000,
    order: 7,
  },
  {
    id: "cr-requests",
    title: "CR Role Request",
    icon: "ShieldCheck",
    description: "Class representative verification and role requests",
    isLocked: false,
    isPinned: false,
    createdAt: 1727827200000,
    order: 8,
  },
];
