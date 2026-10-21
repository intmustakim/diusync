"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Search,
  MoreVertical,
  Lock,
  Unlock,
  Check,
  CheckCheck,
  Pin,
  Paperclip,
  Send,
  Smile,
  Trash2,
  X,
  ShieldCheck,
  GraduationCap,
  LogOut,
  LogIn,
  Loader2,
  AlertCircle,
  ExternalLink,
  MessageSquare,
  Reply,
  Copy,
  Clock,
  ShieldAlert,
  UserX,
  Plus,
  Eye,
  EyeOff,
  Layers,
  HeartPulse,
  BarChart3,
  Volume2,
  VolumeX,
  Sparkles,
  Bell,
  BellOff,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { containsPhishingOrScam, containsBadWords } from "@/lib/community-moderation";
import { useCommunity } from "@/hooks/use-community";
import {
  CommunityTopic,
  CommunityMessage,
  getUserAvatarUrl,
} from "@/lib/community-types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { TelegramEmojiPicker } from "@/components/community/TelegramEmojiPicker";
import { CommunityBloodModal } from "@/components/community/CommunityBloodModal";
import { CommunityPollModal } from "@/components/community/CommunityPollModal";
import { CommunityBloodCard, MatchedDonorsCard } from "@/components/community/CommunityBloodCard";
import { CommunityPollCard } from "@/components/community/CommunityPollCard";
import { TelegramPinnedBanner } from "@/components/community/TelegramPinnedBanner";
import { soundEngine } from "@/lib/community-sounds";
import { TopicSvgIcon, TOPIC_SVG_ICONS, getTopicIconDef } from "@/components/community/TopicIcon";
import { CommunityNoticeCard, CommunityBroadcastCard } from "@/components/community/CommunityNoticeCard";
import { cleanNoticeHtml, Notice, NoticeDetail } from "@/lib/notice-utils";
import { useBroadcasts } from "@/lib/db";
import { ref, onValue, set, get } from "firebase/database";
import { db } from "@/lib/firebase";
import { Calendar, Share2, FileText, Download, Building2, FolderOpen } from "lucide-react";

// Telegram Name Colors based on string hash
const NAME_COLORS = [
  "#e17076", // red
  "#faa774", // orange
  "#a695e7", // purple
  "#7bc862", // green
  "#6ec9cb", // cyan
  "#65aadd", // blue
  "#ee7aae", // pink
];

function getNameColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % NAME_COLORS.length;
  return NAME_COLORS[index];
}

function formatTelegramTime(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatTelegramDate(timestamp: number): string {
  const d = new Date(timestamp);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return "Today";
  }
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

interface CommunityClientViewProps {
  initialTopicId?: string | null;
}

interface MessageContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  message: CommunityMessage | null;
}

interface TopicContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  topic: CommunityTopic | null;
}

interface RestrictModalState {
  isOpen: boolean;
  targetUser: {
    userId: string;
    userName: string;
    userEmail: string;
  } | null;
  durationMinutes: number;
  reason: string;
}

interface NewTopicModalState {
  isOpen: boolean;
  title: string;
  icon: string;
  description: string;
  isPinned: boolean;
  isLocked: boolean;
  isPrivate: boolean;
}

const QUICK_EMOJIS = ["🩸", "🏥", "💉", "📢", "💬", "🤖", "#", "🎓", "📚", "💡", "🚀", "🔥", "⚡", "🔔", "💼", "🎉"];

export function CommunityClientView({ initialTopicId = null }: CommunityClientViewProps) {
  // Client state for selected topic ID
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(initialTopicId);
  const [inputText, setInputText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [topicCategory, setTopicCategory] = useState<"all" | "chat" | "blood" | "notice">("all");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Reply state
  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    text: string;
    userName: string;
  } | null>(null);

  // Telegram Message Context Menu state
  const [messageContextMenu, setMessageContextMenu] = useState<MessageContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    message: null,
  });

  // Telegram Topic Context Menu state (for Admin)
  const [topicContextMenu, setTopicContextMenu] = useState<TopicContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    topic: null,
  });

  // Admin Restrict Modal state
  const [restrictModal, setRestrictModal] = useState<RestrictModalState>({
    isOpen: false,
    targetUser: null,
    durationMinutes: 60,
    reason: "Violation of community conduct",
  });

  // Admin Create Topic Modal state
  const [newTopicModal, setNewTopicModal] = useState<NewTopicModalState>({
    isOpen: false,
    title: "",
    icon: "MessageSquare",
    description: "",
    isPinned: false,
    isLocked: false,
    isPrivate: false,
  });
  const [showTopicEmojiPicker, setShowTopicEmojiPicker] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Message touch timers
  const msgTouchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const msgTouchStartPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Topic touch timers
  const topicTouchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const topicTouchStartPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Sync prop changes
  useEffect(() => {
    setSelectedTopicId(initialTopicId);
  }, [initialTopicId]);

  // Handle browser Back / Forward buttons without any reload
  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      const match = path.match(/\/community\/([^/]+)/);
      if (match && match[1]) {
        setSelectedTopicId(match[1]);
      } else {
        setSelectedTopicId(null);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Protection: Disable text selection highlighting, native right click, and mobile callout context menus
  useEffect(() => {
    const isInputOrTextarea = (target: EventTarget | null): boolean => {
      if (!target || !(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === "input" || tag === "textarea" || target.isContentEditable;
    };

    // 1. Completely disable native browser right-click context menu
    const handleNativeContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    // 2. Prevent text selection start outside of input/textarea
    const handleSelectStart = (e: Event) => {
      if (isInputOrTextarea(e.target)) return;
      e.preventDefault();
    };

    // 3. Prevent native clipboard copy outside of input/textarea
    const handleCopy = (e: ClipboardEvent) => {
      if (isInputOrTextarea(e.target)) return;
      e.preventDefault();
    };

    // 4. Prevent element/image dragging
    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const container = rootRef.current;
    if (container) {
      container.addEventListener("contextmenu", handleNativeContextMenu, { capture: true });
      container.addEventListener("selectstart", handleSelectStart, { capture: true });
      container.addEventListener("copy", handleCopy, { capture: true });
      container.addEventListener("dragstart", handleDragStart, { capture: true });
    }

    return () => {
      if (container) {
        container.removeEventListener("contextmenu", handleNativeContextMenu, { capture: true });
        container.removeEventListener("selectstart", handleSelectStart, { capture: true });
        container.removeEventListener("copy", handleCopy, { capture: true });
        container.removeEventListener("dragstart", handleDragStart, { capture: true });
      }
    };
  }, []);

  // Community data hook
  const {
    user,
    authLoading,
    isAuthorized,
    isAdmin,
    restriction,
    topics,
    topicsLoading,
    messages,
    messagesLoading,
    memberCount,
    loginWithGoogle,
    logout,
    sendMessage,
    deleteMessage,
    restrictUser,
    createTopic,
    togglePinTopic,
    toggleLockTopic,
    togglePrivateTopic,
    deleteTopic,
    typingUsers,
    setTypingStatus,
    onlineCount,
    topicOnlineCount,
    mutedTopicIds,
    toggleMuteTopic,
    isTopicMuted,
    toggleReaction,
    pinTopicMessage,
    unpinTopicMessage,
    sendPoll,
    votePoll,
    sendBloodRequest,
  } = useCommunity(selectedTopicId);

  // Community Features State
  const [isBloodModalOpen, setIsBloodModalOpen] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [inChatSearch, setInChatSearch] = useState("");
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [isSoundMuted, setIsSoundMuted] = useState(false);
  const [chatWallpaper, setChatWallpaper] = useState<"doodle" | "clean">("doodle");
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // DIU Notice Bot & Notification Sync State
  const { broadcasts: syncBroadcasts } = useBroadcasts();
  const [academicNotices, setAcademicNotices] = useState<Notice[]>([]);
  const [loadingAcademicNotices, setLoadingAcademicNotices] = useState(false);
  const [selectedNoticeDetail, setSelectedNoticeDetail] = useState<NoticeDetail | null>(null);
  const [loadingNoticeDetail, setLoadingNoticeDetail] = useState(false);
  const [noticeViews, setNoticeViews] = useState<Record<string, number>>({});

  useEffect(() => {
    const viewsRef = ref(db, "noticeViews");
    const unsub = onValue(
      viewsRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setNoticeViews(snapshot.val());
        }
      },
      (err) => console.warn("Notice views note:", err)
    );
    return () => unsub();
  }, []);

  // Firebase Realtime Sync for Academic Notices (Synced like Notification Model)
  useEffect(() => {
    const noticesRef = ref(db, "academicNotices");
    const unsub = onValue(
      noticesRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          const list: Notice[] = Array.isArray(val) ? val : Object.values(val);
          if (list && list.length > 0) {
            setAcademicNotices(list);
            setLoadingAcademicNotices(false);
            if (typeof window !== "undefined") {
              localStorage.setItem("diu_cached_notices", JSON.stringify(list));
            }
          }
        }
      },
      (err) => console.warn("Firebase academicNotices note:", err)
    );
    return () => unsub();
  }, []);

  // Sync to Firebase only if Firebase is empty (first initialization)
  useEffect(() => {
    if (selectedTopicId === "diu-notice" && academicNotices.length === 0) {
      if (typeof window !== "undefined") {
        const local = localStorage.getItem("diu_cached_notices");
        if (local) {
          try {
            const parsed = JSON.parse(local);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setAcademicNotices(parsed);
              set(ref(db, "academicNotices"), parsed).catch(() => {});
              return;
            }
          } catch (e) {}
        }
      }

      setLoadingAcademicNotices(true);
      fetch("https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice?per_page=35&page=1")
        .then((res) => res.json())
        .then((json) => {
          if (json && json.data) {
            setAcademicNotices(json.data);
            set(ref(db, "academicNotices"), json.data).catch(console.error);
            if (typeof window !== "undefined") {
              localStorage.setItem("diu_cached_notices", JSON.stringify(json.data));
            }
          }
        })
        .catch(console.error)
        .finally(() => setLoadingAcademicNotices(false));
    }
  }, [selectedTopicId, academicNotices.length]);

  // Open Notice Detail: Cached in Firebase & LocalStorage, zero repeated API hits
  const handleOpenNoticeDetail = async (notice: Notice) => {
    setLoadingNoticeDetail(true);
    setSelectedNoticeDetail({
      ...notice,
      article_content: "",
    });

    try {
      const currentViews = noticeViews[notice.id] || 0;
      set(ref(db, `noticeViews/${notice.id}`), currentViews + 1).catch(console.error);
    } catch (e) {
      console.warn("View tracking error:", e);
    }

    const cacheKey = `diu_notice_detail_${notice.slug || notice.id}`;
    if (typeof window !== "undefined") {
      const local = localStorage.getItem(cacheKey);
      if (local) {
        try {
          const parsed = JSON.parse(local);
          if (parsed && parsed.article_content) {
            setSelectedNoticeDetail(parsed);
            setLoadingNoticeDetail(false);
            return;
          }
        } catch (e) {}
      }
    }

    try {
      const snap = await get(ref(db, `noticeDetails/${notice.id}`));
      if (snap.exists()) {
        const fbDetail = snap.val();
        if (fbDetail && fbDetail.article_content) {
          setSelectedNoticeDetail(fbDetail);
          if (typeof window !== "undefined") {
            localStorage.setItem(cacheKey, JSON.stringify(fbDetail));
          }
          setLoadingNoticeDetail(false);
          return;
        }
      }
    } catch (e) {
      console.warn("Firebase notice detail check:", e);
    }

    try {
      const res = await fetch(`https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice/${notice.slug}`);
      const json = await res.json();
      if (json && json.data) {
        setSelectedNoticeDetail(json.data);
        set(ref(db, `noticeDetails/${notice.id}`), json.data).catch(console.error);
        if (typeof window !== "undefined") {
          localStorage.setItem(cacheKey, JSON.stringify(json.data));
        }
      }
    } catch (e) {
      console.error("Notice detail error:", e);
      toast.error("Could not load notice description");
    } finally {
      setLoadingNoticeDetail(false);
    }
  };

  // Real-time bad-word & phishing safety check on message input
  const inputSafetyWarning = useMemo(() => {
    if (!inputText.trim() || isAdmin) return null;
    const phish = containsPhishingOrScam(inputText);
    if (phish.isPhishing) {
      return {
        type: "phishing",
        message: `🚨 ক্ষতিকর ফিশিং/স্ক্যাম লিংক সনাক্ত হয়েছে (${phish.matchedTerm}) — এটি পাঠানো যাবে না।`,
      };
    }
    const bad = containsBadWords(inputText);
    if (bad.hasBadWords) {
      return {
        type: "badword",
        message: `⚠️ আপত্তিকর শব্দ সনাক্ত হয়েছে (${bad.matchedWord}) — অনুগ্রহ করে শালীন ভাষা ব্যবহার করুন।`,
      };
    }
    return null;
  }, [inputText, isAdmin]);

  useEffect(() => {
    setIsSoundMuted(soundEngine.getMuted());
  }, []);

  // Active topic object
  const activeTopic = useMemo(() => {
    if (!selectedTopicId) return null;
    return topics.find((t) => t.id === selectedTopicId) || topics[0] || null;
  }, [topics, selectedTopicId]);

  // Filter messages for display (privacy filter, in-chat search & bot notice sync)
  const displayMessages = useMemo(() => {
    let list = messages;

    // If selectedTopicId is "diu-notice", automatically synthesize bot messages from DIU notices & broadcasts
    if (selectedTopicId === "diu-notice") {
      const botMessages: CommunityMessage[] = [];

      // 1. Add DIU Sync Broadcasts as bot messages
      const activeBroadcasts = syncBroadcasts.filter((b) => b.active);
      activeBroadcasts.forEach((b) => {
        botMessages.push({
          id: `broadcast-${b.id}`,
          topicId: "diu-notice",
          userId: "diu-sync-bot",
          userName: "DIU Sync Bot",
          userEmail: "bot@diu.edu.bd",
          userPhoto: "https://api.dicebear.com/7.x/bottts/svg?seed=diusync-bot",
          isBot: true,
          text: b.title,
          createdAt: b.createdAt || Date.now(),
          broadcastData: b,
        });
      });

      // 2. Add DIU Academic Notices as bot messages
      academicNotices.forEach((n, idx) => {
        const timeParsed = n.create_at ? new Date(n.create_at).getTime() : 0;
        const msgTime = !isNaN(timeParsed) && timeParsed > 0
          ? timeParsed
          : Date.now() - (idx * 3600000);

        botMessages.push({
          id: `notice-${n.id}`,
          topicId: "diu-notice",
          userId: "diu-sync-bot",
          userName: "DIU Sync Bot",
          userEmail: "bot@diu.edu.bd",
          userPhoto: "https://api.dicebear.com/7.x/bottts/svg?seed=diusync-bot",
          isBot: true,
          text: n.title,
          createdAt: msgTime,
          noticeData: n,
        });
      });

      // Combine admin/manual messages with bot messages
      const existingIds = new Set(messages.map((m) => m.id));
      const newBotMessages = botMessages.filter((bm) => !existingIds.has(bm.id));

      list = [...list, ...newBotMessages];
      list.sort((a, b) => a.createdAt - b.createdAt);
    }

    // Privacy filter: if targetUserId is set, only that user and admins see it
    list = list.filter((msg) => {
      if (msg.targetUserId) {
        return user && (user.uid === msg.targetUserId || isAdmin);
      }
      return true;
    });

    if (!inChatSearch.trim()) return list;
    const q = inChatSearch.toLowerCase().trim();
    return list.filter((m) => {
      if (m.text.toLowerCase().includes(q)) return true;
      if (m.userName.toLowerCase().includes(q)) return true;
      if (m.noticeData) {
        if (m.noticeData.title?.toLowerCase().includes(q)) return true;
        if (m.noticeData.department?.toLowerCase().includes(q)) return true;
        if (m.noticeData.notice_category?.toLowerCase().includes(q)) return true;
      }
      if (m.broadcastData) {
        if (m.broadcastData.title?.toLowerCase().includes(q)) return true;
        if (m.broadcastData.message?.toLowerCase().includes(q)) return true;
      }
      if (m.bloodRequest) {
        if (m.bloodRequest.bloodGroup.toLowerCase().includes(q)) return true;
        if (m.bloodRequest.hospital.toLowerCase().includes(q)) return true;
        if (m.bloodRequest.patientIssue.toLowerCase().includes(q)) return true;
      }
      if (m.poll && m.poll.question.toLowerCase().includes(q)) return true;
      return false;
    });
  }, [messages, selectedTopicId, syncBroadcasts, academicNotices, inChatSearch, user, isAdmin]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedTopicId]);

  // Filter topics based on search & category
  const filteredTopics = useMemo(() => {
    let list = topics;

    // Filter by topic category
    if (topicCategory === "chat") {
      list = list.filter(
        (t) =>
          t.id === "main-chat" ||
          t.id === "general" ||
          t.icon === "MessageSquare" ||
          t.icon === "Hash" ||
          t.title.toLowerCase().includes("chat") ||
          t.title.toLowerCase().includes("general")
      );
    } else if (topicCategory === "blood") {
      list = list.filter(
        (t) =>
          t.id === "blood-donate" ||
          t.icon === "HeartPulse" ||
          t.title.toLowerCase().includes("blood")
      );
    } else if (topicCategory === "notice") {
      list = list.filter(
        (t) =>
          t.id === "diu-notice" ||
          t.id === "announcement" ||
          t.id === "updates" ||
          t.icon === "Bell" ||
          t.icon === "Megaphone" ||
          t.icon === "Bot" ||
          t.title.toLowerCase().includes("notice") ||
          t.title.toLowerCase().includes("announcement") ||
          t.title.toLowerCase().includes("update")
      );
    }

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.lastMessage && t.lastMessage.toLowerCase().includes(q))
    );
  }, [topics, topicCategory, searchQuery]);

  // Track chat scroll position to toggle the floating 'Scroll to Bottom' button
  const handleMessagesScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const distanceToBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
    setShowScrollBottom(distanceToBottom > 240);
  };

  // Instant topic selection with ZERO reload
  const handleSelectTopic = (topic: CommunityTopic) => {
    setSelectedTopicId(topic.id);
    if (typeof window !== "undefined") {
      window.history.pushState({ topicId: topic.id }, "", `/community/${topic.id}`);
    }
  };

  // Instant back to topics on mobile with ZERO reload
  const handleBackToTopics = () => {
    setSelectedTopicId(null);
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", "/community");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image file size must be under 8MB");
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setSelectedFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSend = async () => {
    if (!selectedTopicId || (!inputText.trim() && !selectedFile)) return;

    // Safety check: block sending if prohibited phishing or bad words are present (non-admins)
    if (inputSafetyWarning && !isAdmin) {
      toast.error(inputSafetyWarning.message, { duration: 5000 });
      return;
    }

    if (selectedTopicId) {
      setTypingStatus(selectedTopicId, false);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    }

    setIsSending(true);
    let uploadedUrl: string | undefined = undefined;

    try {
      if (selectedFile) {
        setIsUploading(true);
        const formData = new FormData();
        formData.append("image", selectedFile);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const uploadData = await uploadRes.json();
        if (uploadData.success && uploadData.data?.url) {
          uploadedUrl = uploadData.data.url;
        } else {
          throw new Error(uploadData?.error?.message || "Failed to upload image");
        }
      }

      const success = await sendMessage(
        selectedTopicId,
        inputText,
        uploadedUrl,
        replyTarget ? replyTarget : undefined
      );

      if (success) {
        setInputText("");
        handleClearImage();
        setReplyTarget(null);
        setShowEmojiPicker(false);
      }
    } catch (err: any) {
      console.warn("Sending issue:", err?.message || err);
      toast.error(err.message || "Failed to send message");
    } finally {
      setIsSending(false);
      setIsUploading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const insertEmoji = (emoji: string) => {
    setInputText((prev) => prev + emoji);
  };

  // ---------------------------------------------------------------------------
  // Message Context Menu Handlers (Desktop Right Click + Mobile Long Press)
  // ---------------------------------------------------------------------------
  const openMessageContextMenu = useCallback((clientX: number, clientY: number, msg: CommunityMessage) => {
    const menuWidth = 220;
    const menuHeight = 220;
    const x = Math.min(clientX, window.innerWidth - menuWidth - 10);
    const y = Math.min(clientY, window.innerHeight - menuHeight - 10);

    setMessageContextMenu({
      isOpen: true,
      x: Math.max(10, x),
      y: Math.max(10, y),
      message: msg,
    });
  }, []);

  const closeMessageContextMenu = useCallback(() => {
    setMessageContextMenu((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleMessageContextMenu = (e: React.MouseEvent, msg: CommunityMessage) => {
    e.preventDefault();
    e.stopPropagation();
    openMessageContextMenu(e.clientX, e.clientY, msg);
  };

  const handleMessageTouchStart = (e: React.TouchEvent, msg: CommunityMessage) => {
    const touch = e.touches[0];
    msgTouchStartPos.current = { x: touch.clientX, y: touch.clientY };

    msgTouchTimerRef.current = setTimeout(() => {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(40);
      }
      openMessageContextMenu(touch.clientX, touch.clientY, msg);
    }, 450);
  };

  const handleMessageTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const dist = Math.hypot(
      touch.clientX - msgTouchStartPos.current.x,
      touch.clientY - msgTouchStartPos.current.y
    );
    if (dist > 10 && msgTouchTimerRef.current) {
      clearTimeout(msgTouchTimerRef.current);
      msgTouchTimerRef.current = null;
    }
  };

  const handleMessageTouchEnd = () => {
    if (msgTouchTimerRef.current) {
      clearTimeout(msgTouchTimerRef.current);
      msgTouchTimerRef.current = null;
    }
  };

  // ---------------------------------------------------------------------------
  // Topic Context Menu Handlers (Admin Right Click & Long Press on Sidebar)
  // ---------------------------------------------------------------------------
  const openTopicContextMenu = useCallback(
    (clientX: number, clientY: number, topic: CommunityTopic) => {
      if (!isAdmin) return;
      const menuWidth = 240;
      const menuHeight = 260;
      const x = Math.min(clientX, window.innerWidth - menuWidth - 10);
      const y = Math.min(clientY, window.innerHeight - menuHeight - 10);

      setTopicContextMenu({
        isOpen: true,
        x: Math.max(10, x),
        y: Math.max(10, y),
        topic,
      });
    },
    [isAdmin]
  );

  const closeTopicContextMenu = useCallback(() => {
    setTopicContextMenu((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleTopicContextMenu = (e: React.MouseEvent, topic: CommunityTopic) => {
    e.preventDefault();
    e.stopPropagation();
    openTopicContextMenu(e.clientX, e.clientY, topic);
  };

  const handleTopicTouchStart = (e: React.TouchEvent, topic: CommunityTopic) => {
    const touch = e.touches[0];
    topicTouchStartPos.current = { x: touch.clientX, y: touch.clientY };

    topicTouchTimerRef.current = setTimeout(() => {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(40);
      }
      openTopicContextMenu(touch.clientX, touch.clientY, topic);
    }, 450);
  };

  const handleTopicTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const dist = Math.hypot(
      touch.clientX - topicTouchStartPos.current.x,
      touch.clientY - topicTouchStartPos.current.y
    );
    if (dist > 10 && topicTouchTimerRef.current) {
      clearTimeout(topicTouchTimerRef.current);
      topicTouchTimerRef.current = null;
    }
  };

  const handleTopicTouchEnd = () => {
    if (topicTouchTimerRef.current) {
      clearTimeout(topicTouchTimerRef.current);
      topicTouchTimerRef.current = null;
    }
  };

  // Close menus on outside click or scroll
  useEffect(() => {
    const handleClickOutside = () => {
      if (messageContextMenu.isOpen) closeMessageContextMenu();
      if (topicContextMenu.isOpen) closeTopicContextMenu();
    };
    window.addEventListener("click", handleClickOutside);
    window.addEventListener("scroll", handleClickOutside, true);
    return () => {
      window.removeEventListener("click", handleClickOutside);
      window.removeEventListener("scroll", handleClickOutside, true);
    };
  }, [messageContextMenu.isOpen, topicContextMenu.isOpen, closeMessageContextMenu, closeTopicContextMenu]);

  // Context Menu Actions
  const handleCopyMessageText = (text: string) => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(text);
      toast.success("Text copied to clipboard");
    }
    closeMessageContextMenu();
  };

  const handleReplyToMessage = (msg: CommunityMessage) => {
    setReplyTarget({
      id: msg.id,
      text: msg.text || (msg.imageUrl ? "Attachment" : ""),
      userName: msg.userName,
    });
    closeMessageContextMenu();
  };

  const handleDeleteFromContext = async (msg: CommunityMessage) => {
    if (!selectedTopicId) return;
    closeMessageContextMenu();
    await deleteMessage(selectedTopicId, msg.id, msg.userId);
  };

  const handleOpenRestrictModal = (msg: CommunityMessage) => {
    closeMessageContextMenu();
    setRestrictModal({
      isOpen: true,
      targetUser: {
        userId: msg.userId,
        userName: msg.userName,
        userEmail: msg.userEmail,
      },
      durationMinutes: 60,
      reason: "Violation of community rules",
    });
  };

  const handleApplyRestriction = async () => {
    if (!restrictModal.targetUser) return;
    const ok = await restrictUser(
      restrictModal.targetUser.userId,
      restrictModal.targetUser.userEmail,
      restrictModal.targetUser.userName,
      restrictModal.durationMinutes,
      restrictModal.reason
    );
    if (ok) {
      setRestrictModal({ isOpen: false, targetUser: null, durationMinutes: 60, reason: "" });
    }
  };

  const handleCreateNewTopic = async () => {
    if (!newTopicModal.title.trim()) {
      toast.error("Please enter a topic title");
      return;
    }

    const createdSlug = await createTopic({
      title: newTopicModal.title,
      icon: newTopicModal.icon || "MessageSquare",
      description: newTopicModal.description,
      isPinned: newTopicModal.isPinned,
      isLocked: newTopicModal.isLocked,
      isPrivate: newTopicModal.isPrivate,
    });

    if (createdSlug) {
      setNewTopicModal({
        isOpen: false,
        title: "",
        icon: "MessageSquare",
        description: "",
        isPinned: false,
        isLocked: false,
        isPrivate: false,
      });
      // Switch to newly created topic instantly
      setSelectedTopicId(createdSlug);
      if (typeof window !== "undefined") {
        window.history.pushState({ topicId: createdSlug }, "", `/community/${createdSlug}`);
      }
    }
  };

  // Determine whether chat room is open on mobile:
  const hasActiveTopic = Boolean(selectedTopicId);

  return (
    <div
      ref={rootRef}
      onContextMenu={(e) => e.preventDefault()}
      className="community-protected-view flex h-screen h-[100dvh] md:h-[calc(100dvh-4rem)] w-full overflow-hidden bg-background text-foreground font-sans select-none relative"
    >
      {/* Background Ambient Glow matching website */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full h-[50vh] bg-primary/5 blur-[130px] rounded-full pointer-events-none" />

      {/* =========================================================================
          LEFT COLUMN: TELEGRAM TOPICS SIDEBAR (Screenshot 1)
          - On Desktop (md:): Always visible (320px/360px).
          - On Mobile (< md): Visible ONLY when NO active topic is selected (/community).
         ========================================================================= */}
      <aside
        className={`w-full md:w-[320px] lg:w-[360px] shrink-0 border-r border-border/50 bg-card/85 dark:bg-card/40 backdrop-blur-2xl flex flex-col h-full z-20 ${
          hasActiveTopic ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Sidebar Header (Screenshot 1 top bar) */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-border/40 shrink-0 bg-card/60 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <Link
              href="/menu"
              className="p-2 -ml-1 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted/60 transition-colors"
              title="Back to DIU Sync Menu"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-[17px] font-bold leading-tight text-foreground flex items-center gap-1.5">
                <span>DIU Sync</span>
              </h1>
              <p className="text-[12px] text-muted-foreground leading-tight flex items-center gap-1.5">
                <span>{memberCount} members</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Admin: Create New Topic Button */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setNewTopicModal({
                    isOpen: true,
                    title: "",
                    icon: "MessageSquare",
                    description: "",
                    isPinned: false,
                    isLocked: false,
                    isPrivate: false,
                  });
                }}
                className="px-3 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl transition-all flex items-center gap-1 text-xs font-bold shadow-sm cursor-pointer"
                title="Create New Topic (Admin)"
              >
                <Plus className="h-4 w-4" />
                <span className="text-[11px]">New</span>
              </button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-xl transition-colors"
                  aria-label="Options"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 bg-card border border-border/60 text-foreground shadow-lift rounded-2xl p-1.5"
              >
                <div className="px-3 py-2 text-xs text-muted-foreground">
                  {user ? (
                    <div>
                      <div className="flex items-center gap-2.5 mb-1.5">
                        <Avatar className="w-8 h-8 rounded-full border border-border/50">
                          <AvatarImage src={getUserAvatarUrl(user.photoURL, user.email, user.displayName)} alt="avatar" />
                          <AvatarFallback className="text-[10px] font-bold bg-primary text-primary-foreground">
                            {user.displayName?.slice(0, 2).toUpperCase() || "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-foreground truncate">{user.displayName || "User"}</p>
                          <p className="truncate text-[11px] opacity-80">{user.email}</p>
                        </div>
                      </div>
                      {isAdmin ? (
                        <Badge variant="outline" className="border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold mt-0.5">
                          👑 Administrator
                        </Badge>
                      ) : isAuthorized ? (
                        <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold mt-0.5 gap-1">
                          <ShieldCheck className="h-3 w-3" /> DIU Verified
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold mt-0.5 gap-1">
                          <AlertCircle className="h-3 w-3" /> Not a DIU Email
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <p>Not signed in</p>
                  )}
                </div>
                <DropdownMenuSeparator className="bg-border/40" />
                {user ? (
                  <DropdownMenuItem
                    onClick={logout}
                    className="flex items-center gap-2 cursor-pointer text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300 rounded-xl text-xs font-semibold py-2"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onClick={loginWithGoogle}
                    className="flex items-center gap-2 cursor-pointer text-primary hover:bg-muted/60 rounded-xl text-xs font-semibold py-2"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Sign In with DIU Email</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="bg-border/40" />
                <DropdownMenuItem asChild>
                  <Link
                    href="/"
                    className="flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-xl text-xs py-2"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Go to DIU Routine</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Topics Search Bar */}
        <div className="px-3.5 py-2.5 shrink-0 border-b border-border/40">
          <div className="relative flex items-center">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-8 h-9 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-primary/40 placeholder:text-muted-foreground"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 text-muted-foreground hover:text-foreground p-0.5 rounded-full hover:bg-muted cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Chips Bar */}
        <div className="px-3.5 py-2 shrink-0 border-b border-border/40 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: "all", label: "All", count: topics.length },
            { id: "chat", label: "💬 Chats" },
            { id: "blood", label: "🩸 Blood", isAlert: true },
            { id: "notice", label: "📢 Notices" },
          ].map((cat) => {
            const isActive = topicCategory === cat.id;
            return (
              <Button
                key={cat.id}
                type="button"
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => setTopicCategory(cat.id as any)}
                className={`h-7 px-3 rounded-full text-xs font-semibold shrink-0 gap-1.5 ${
                  isActive
                    ? "shadow-xs scale-[1.02]"
                    : "border-border/50 bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{cat.label}</span>
                {cat.isAlert && (
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                )}
                {cat.count !== undefined && (
                  <Badge
                    variant={isActive ? "secondary" : "outline"}
                    className="text-[10px] h-4 px-1 rounded-full font-bold ml-0.5"
                  >
                    {cat.count}
                  </Badge>
                )}
              </Button>
            );
          })}
        </div>

        {/* Verification Alert Banner if Not Logged in or Non-DIU */}
        {!authLoading && !isAdmin && (!user || !isAuthorized) && (
          <div className="mx-3 my-2 p-3 rounded-2xl bg-primary/5 border border-primary/20 text-xs shrink-0 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-foreground leading-tight">
                DIU Email Required to Post
              </p>
              <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">
                Only <span className="text-primary font-bold">@diu.edu.bd</span> &{" "}
                <span className="text-primary font-bold">@daffodilvarsity.edu.bd</span> accounts can send messages.
              </p>
              <button
                onClick={loginWithGoogle}
                className="mt-2 w-full py-1.5 px-2 bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in with Google</span>
              </button>
            </div>
          </div>
        )}

        {/* Real-time Topics List (Right-Click and Long-Press enabled for Admin) */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {topicsLoading ? (
            <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mb-2 text-primary" />
              <p className="text-xs">Loading topics...</p>
            </div>
          ) : filteredTopics.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-xs">No topics found</div>
          ) : (
            filteredTopics.map((topic) => {
              const isSelected = selectedTopicId === topic.id;
              const previewText =
                topic.id === "diu-notice" && academicNotices.length > 0
                  ? `🤖 ${academicNotices[0].title}`
                  : topic.lastMessage || topic.description || "No messages yet";

              return (
                <div
                  key={topic.id}
                  onClick={() => handleSelectTopic(topic)}
                  onContextMenu={(e) => handleTopicContextMenu(e, topic)}
                  onTouchStart={(e) => handleTopicTouchStart(e, topic)}
                  onTouchMove={handleTopicTouchMove}
                  onTouchEnd={handleTopicTouchEnd}
                  className={`px-3 py-2.5 flex items-center gap-3 cursor-pointer select-none rounded-2xl transition-all duration-150 touch-pan-y border ${
                    isSelected
                      ? "bg-primary/10 dark:bg-primary/15 border-primary/25 shadow-xs"
                      : "border-transparent hover:bg-muted/50 hover:border-border/30"
                  }`}
                  title="Right-click or long-press for topic options (Mute/Unmute)"
                >
                  {/* Topic Icon Container */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${getTopicIconDef(topic.icon).bgClass}`}>
                    <TopicSvgIcon icon={topic.icon} size="md" />
                  </div>

                  {/* Topic Content & Real-time Last Message Preview */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 truncate">
                        <h2
                          className={`text-[14.5px] truncate leading-tight ${
                            isSelected
                              ? "text-primary font-bold"
                              : "text-foreground font-semibold"
                          }`}
                        >
                          {topic.title}
                        </h2>
                        {topic.isPrivate && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 shrink-0">
                            Private
                          </span>
                        )}
                        {mutedTopicIds.includes(topic.id) && (
                          <span title="Notifications Muted" className="shrink-0">
                            <BellOff className="h-3 w-3 text-muted-foreground" />
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0 text-muted-foreground text-[11px]">
                        {topic.isLocked ? (
                          <span title="Locked">
                            <Lock className="h-3 w-3 text-muted-foreground" />
                          </span>
                        ) : (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        )}
                        <span>
                          {topic.lastMessageTime
                            ? formatTelegramDate(topic.lastMessageTime)
                            : formatTelegramDate(topic.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <p
                        className={`text-[12.5px] truncate leading-tight ${
                          isSelected ? "text-primary/90 font-medium" : "text-muted-foreground"
                        }`}
                      >
                        {previewText}
                      </p>
                      {topic.isPinned && (
                        <Pin className="h-3.5 w-3.5 text-primary shrink-0 fill-primary/30" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* =========================================================================
          RIGHT COLUMN: ACTIVE TOPIC CHAT ROOM (Screenshot 2)
          - On Desktop (md:): Always visible.
          - On Mobile (< md): Visible ONLY when a topic is selected.
         ========================================================================= */}
      <main
        className={`flex-1 flex flex-col h-full bg-background relative overflow-hidden ${
          !hasActiveTopic ? "hidden md:flex" : "flex"
        }`}
      >
        {activeTopic ? (
          <>
            {/* Chat Header */}
            <div className="h-16 px-4 sm:px-6 flex items-center justify-between border-b border-border/40 bg-card/80 dark:bg-card/40 backdrop-blur-xl shrink-0 z-10">
              <div className="flex items-center gap-3 min-w-0">
                {/* Mobile Back Button: Instantly goes back to topic list without reload */}
                <button
                  type="button"
                  onClick={handleBackToTopics}
                  className="md:hidden p-2 -ml-1 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted/60 transition-colors"
                  aria-label="Back to topics"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${getTopicIconDef(activeTopic.icon).bgClass}`}>
                  <TopicSvgIcon icon={activeTopic.icon} size="md" />
                </div>

                <div className="min-w-0">
                  <h2 className="text-[15.5px] font-bold text-foreground leading-tight truncate flex items-center gap-1.5">
                    <span>{activeTopic.title}</span>
                    {activeTopic.isLocked && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
                    {activeTopic.isPrivate && (
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded-md font-bold">
                        Private
                      </span>
                    )}
                  </h2>
                  <p className="text-[12px] text-muted-foreground leading-tight truncate">
                    {typingUsers.length > 0 ? (
                      <span className="text-primary font-semibold flex items-center gap-1.5 animate-in fade-in duration-150">
                        <span className="inline-flex items-center gap-0.5">
                          <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
                        </span>
                        <span>{typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" />
                          <span>{topicOnlineCount} online</span>
                        </span>
                        <span className="opacity-40">•</span>
                        <span>{onlineCount} in community</span>
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {/* Search In Chat Toggle */}
                <button
                  type="button"
                  onClick={() => setShowInChatSearch(!showInChatSearch)}
                  className={`p-2 rounded-xl transition-colors ${
                    showInChatSearch
                      ? "text-primary bg-primary/10 border border-primary/20"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }`}
                  title="Search in this topic"
                >
                  <Search className="h-4 w-4" />
                </button>

                {/* Topic-specific Notification Mute/Unmute */}
                <button
                  type="button"
                  onClick={() => selectedTopicId && toggleMuteTopic(selectedTopicId)}
                  className={`p-2 rounded-xl transition-colors ${
                    selectedTopicId && isTopicMuted(selectedTopicId)
                      ? "text-amber-500 bg-amber-500/10 border border-amber-500/20"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }`}
                  title={
                    selectedTopicId && isTopicMuted(selectedTopicId)
                      ? "Unmute Topic Notifications (Currently Muted)"
                      : "Mute Topic Notifications"
                  }
                >
                  {selectedTopicId && isTopicMuted(selectedTopicId) ? (
                    <BellOff className="h-4 w-4" />
                  ) : (
                    <Bell className="h-4 w-4" />
                  )}
                </button>

                {/* Sound Mute/Unmute */}
                <button
                  type="button"
                  onClick={() => {
                    const muted = soundEngine.toggleMute();
                    setIsSoundMuted(muted);
                    toast.info(muted ? "Sound muted 🔇" : "Telegram sounds enabled 🔊");
                  }}
                  className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-xl transition-colors"
                  title={isSoundMuted ? "Unmute sound" : "Mute sound"}
                >
                  {isSoundMuted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4 text-primary" />}
                </button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-xl transition-colors"
                      aria-label="Topic options"
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-56 bg-card/95 backdrop-blur-2xl border-border/60 text-foreground shadow-lift rounded-2xl p-1.5"
                  >
                    <DropdownMenuItem
                      onClick={() => selectedTopicId && toggleMuteTopic(selectedTopicId)}
                      className="text-xs cursor-pointer hover:bg-muted/70 rounded-xl py-2 flex items-center gap-2"
                    >
                      {selectedTopicId && isTopicMuted(selectedTopicId) ? (
                        <>
                          <Bell className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Unmute Notifications</span>
                        </>
                      ) : (
                        <>
                          <BellOff className="h-3.5 w-3.5 text-amber-500" />
                          <span>Mute Notifications</span>
                        </>
                      )}
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        setChatWallpaper((prev) => (prev === "doodle" ? "clean" : "doodle"));
                        toast.info(chatWallpaper === "doodle" ? "Wallpaper: Clean Mode" : "Wallpaper: Subtle Grid Pattern");
                      }}
                      className="text-xs cursor-pointer hover:bg-muted/70 rounded-xl py-2 flex items-center gap-2"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      <span>{chatWallpaper === "doodle" ? "Clean Background" : "Subtle Grid Wallpaper"}</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          navigator.clipboard.writeText(window.location.href);
                          toast.success("Topic link copied to clipboard");
                        }
                      }}
                      className="text-xs cursor-pointer hover:bg-muted/70 rounded-xl py-2"
                    >
                      Copy Topic Link
                    </DropdownMenuItem>

                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator className="bg-border/40 my-1" />
                        <DropdownMenuItem
                          onClick={() => togglePinTopic(activeTopic)}
                          className="text-xs cursor-pointer hover:bg-muted/70 rounded-xl py-2"
                        >
                          <Pin className="h-3.5 w-3.5 mr-2 text-primary" />
                          <span>{activeTopic.isPinned ? "Unpin Topic" : "Pin Topic"}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => toggleLockTopic(activeTopic)}
                          className="text-xs cursor-pointer hover:bg-muted/70 rounded-xl py-2"
                        >
                          {activeTopic.isLocked ? (
                            <>
                              <Unlock className="h-3.5 w-3.5 mr-2 text-emerald-500" />
                              <span>Unlock Topic</span>
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5 mr-2 text-amber-500" />
                              <span>Lock Topic</span>
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => togglePrivateTopic(activeTopic)}
                          className="text-xs cursor-pointer hover:bg-muted/70 rounded-xl py-2"
                        >
                          {activeTopic.isPrivate ? (
                            <>
                              <Eye className="h-3.5 w-3.5 mr-2 text-primary" />
                              <span>Make Public</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5 mr-2 text-amber-500" />
                              <span>Make Private</span>
                            </>
                          )}
                        </DropdownMenuItem>
                      </>
                    )}

                    <DropdownMenuSeparator className="bg-border/40 my-1" />
                    <DropdownMenuItem
                      onClick={() =>
                        toast.info(
                          "Community rules: Be respectful, ask questions, and follow DIU code of conduct."
                        )
                      }
                      className="text-xs cursor-pointer hover:bg-muted/70 rounded-xl py-2"
                    >
                      Community Guidelines
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* In-Chat Search Bar */}
            {showInChatSearch && (
              <div className="bg-card/90 backdrop-blur-xl border-b border-border/40 px-4 py-2.5 flex items-center gap-2 z-20">
                <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                <input
                  type="text"
                  value={inChatSearch}
                  onChange={(e) => setInChatSearch(e.target.value)}
                  placeholder="Search in this topic..."
                  className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
                  autoFocus
                />
                {inChatSearch && (
                  <span className="text-[11px] text-muted-foreground mr-1">
                    {displayMessages.length} found
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setInChatSearch("");
                    setShowInChatSearch(false);
                  }}
                  className="p-1 text-muted-foreground hover:text-foreground rounded-lg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Telegram Pinned Message Banner */}
            <TelegramPinnedBanner
              pinnedMessageId={activeTopic.pinnedMessageId}
              pinnedMessageText={activeTopic.pinnedMessageText}
              pinnedMessageAuthor={activeTopic.pinnedMessageAuthor}
              isAdmin={isAdmin}
              onJumpToMessage={(msgId) => {
                const el = document.getElementById(`msg-${msgId}`);
                if (el) {
                  el.scrollIntoView({ behavior: "smooth", block: "center" });
                  el.classList.add("ring-2", "ring-amber-400");
                  setTimeout(() => el.classList.remove("ring-2", "ring-amber-400"), 2500);
                } else {
                  toast.info("Pinned message is higher up in history");
                }
              }}
              onUnpin={() => unpinTopicMessage(activeTopic.id)}
            />

            {/* Messages Container with Bubbles & Avatars */}
            <div
              ref={messagesContainerRef}
              onScroll={handleMessagesScroll}
              className={`flex-1 overflow-y-auto px-3 sm:px-6 py-4 flex flex-col gap-3 custom-scrollbar transition-all relative ${
                chatWallpaper === "doodle"
                  ? "bg-[radial-gradient(rgba(var(--foreground),0.035)_1px,transparent_1px)] [background-size:22px_22px]"
                  : ""
              }`}
              onClick={() => setShowEmojiPicker(false)}
            >
              {/* Centered Date Badge */}
              <div className="flex justify-center my-1.5">
                <span className="px-3.5 py-1 rounded-full bg-card/90 backdrop-blur-md text-[11.5px] font-medium text-muted-foreground shadow-xs select-none border border-border/50">
                  {activeTopic.createdAt ? formatTelegramDate(activeTopic.createdAt) : "Welcome"}
                </span>
              </div>

              {/* System Announcement Badge */}
              <div className="flex justify-center my-1">
                <div className="px-4 py-1.5 rounded-2xl bg-card/85 text-[12px] text-muted-foreground text-center max-w-sm border border-border/50 shadow-xs font-medium backdrop-blur-md">
                  {selectedTopicId === "diu-notice"
                    ? "🤖 DIU Sync Bot automatically pushes all official DIU notices & campus alerts here"
                    : activeTopic.isLocked
                    ? `This topic is restricted for broadcasts`
                    : `The topic "${activeTopic.icon} ${activeTopic.title}" is active`}
                </div>
              </div>

              {/* Messages Feed */}
              {messagesLoading || (selectedTopicId === "diu-notice" && loadingAcademicNotices && displayMessages.length === 0) ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : displayMessages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                  <div className="w-16 h-16 rounded-2xl bg-card border border-border/60 flex items-center justify-center text-3xl mb-3 shadow-lift">
                    {inChatSearch ? "🔍" : activeTopic.icon || "💬"}
                  </div>
                  <h3 className="text-base font-bold text-foreground mb-1">
                    {inChatSearch
                      ? `No messages matching "${inChatSearch}"`
                      : `No messages in #${activeTopic.title} yet`}
                  </h3>
                  <p className="text-xs max-w-xs leading-relaxed text-muted-foreground">
                    {inChatSearch
                      ? "Try searching with different keywords."
                      : activeTopic.isLocked
                      ? "This topic is broadcast-only for official updates."
                      : "Be the first to say hello or ask a question!"}
                  </p>
                </div>
              ) : (
                displayMessages.map((msg) => {
                  const isMyMessage = user && user.uid === msg.userId;
                  const nameColor = getNameColor(msg.userName || "User");
                  const avatarUrl = getUserAvatarUrl(msg.userPhoto, msg.userEmail, msg.userName);

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 group ${isMyMessage ? "justify-end" : "justify-start"}`}
                    >
                      {/* Left Avatar for Incoming Messages */}
                      {!isMyMessage && (
                        <Avatar className={`w-8 h-8 rounded-full overflow-hidden shrink-0 self-end mb-0.5 shadow-xs border ${
                          msg.isBot || msg.userId === "diu-sync-bot"
                            ? "border-cyan-500/50 bg-cyan-500/10 ring-2 ring-cyan-500/20"
                            : "border-border/50 ring-2 ring-background"
                        }`}>
                          <AvatarImage
                            src={msg.isBot || msg.userId === "diu-sync-bot" ? "https://api.dicebear.com/7.x/bottts/svg?seed=diusync-bot" : avatarUrl}
                            alt={msg.userName}
                          />
                          <AvatarFallback className="text-[10px] font-bold bg-muted text-muted-foreground">
                            {msg.isBot || msg.userId === "diu-sync-bot" ? "🤖" : msg.userName ? msg.userName.slice(0, 2).toUpperCase() : "U"}
                          </AvatarFallback>
                        </Avatar>
                      )}

                      {/* Message Bubble with Desktop Right-Click & Mobile Long-Press */}
                      <div
                        id={`msg-${msg.id}`}
                        onContextMenu={(e) => handleMessageContextMenu(e, msg)}
                        onTouchStart={(e) => handleMessageTouchStart(e, msg)}
                        onTouchMove={handleMessageTouchMove}
                        onTouchEnd={handleMessageTouchEnd}
                        className={`relative max-w-[88%] sm:max-w-[75%] md:max-w-[70%] rounded-2xl p-3.5 transition-all cursor-pointer active:scale-[0.99] select-none touch-pan-y ${
                          msg.isSystemNotice && msg.noticeType === "moderation"
                            ? "bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200 shadow-sm"
                            : isMyMessage
                            ? "bg-gradient-to-tr from-primary via-primary to-primary/95 text-primary-foreground rounded-br-xs border border-primary/25 shadow-lift"
                            : "bg-card/95 dark:bg-card/80 backdrop-blur-md text-foreground rounded-bl-xs border border-border/60 shadow-soft"
                        }`}
                      >
                        {/* Sender info */}
                        {!isMyMessage && (
                          <div className="flex items-center gap-2 mb-1.5">
                            <span
                              className="font-bold text-[13px] leading-none"
                              style={{ color: msg.isBot || msg.userId === "diu-sync-bot" ? "#06b6d4" : nameColor }}
                            >
                              {msg.userName}
                            </span>
                            {msg.isBot || msg.userId === "diu-sync-bot" ? (
                              <Badge variant="outline" className="text-[10px] bg-cyan-500/15 border-cyan-500/30 text-cyan-700 dark:text-cyan-300 font-bold px-2 py-0.5 rounded-full gap-1 shadow-xs">
                                🤖 DIU Sync Bot
                              </Badge>
                            ) : msg.isSystemNotice ? (
                              <Badge variant="destructive" className="text-[10px] font-bold px-1.5 py-0.5 rounded-full gap-1">
                                🤖 System
                              </Badge>
                            ) : msg.isAdmin ? (
                              <Badge variant="outline" className="text-[10px] bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full gap-1 shadow-xs">
                                👑 Admin
                              </Badge>
                            ) : msg.isFaculty ? (
                              <Badge variant="outline" className="text-[10px] bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-indigo-300 font-bold px-2 py-0.5 rounded-full gap-1 shadow-xs">
                                <GraduationCap className="h-2.5 w-2.5" /> Faculty
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[10px] font-semibold px-2 py-0.5 rounded-full">
                                DIU Student
                              </Badge>
                            )}
                          </div>
                        )}

                        {/* Reply Preview inside Bubble */}
                        {msg.replyTo && (
                          <div className={`mb-2 p-1.5 pl-2.5 rounded-xl text-xs ${
                            isMyMessage
                              ? "bg-black/15 border-l-2 border-white/80 text-white/90"
                              : "bg-muted/60 border-l-2 border-primary text-foreground"
                          }`}>
                            <p className={`font-bold text-[11px] leading-none mb-0.5 ${isMyMessage ? "text-white" : "text-primary"}`}>
                              {msg.replyTo.userName}
                            </p>
                            <p className="text-[11px] truncate leading-tight opacity-90">
                              {msg.replyTo.text}
                            </p>
                          </div>
                        )}

                        {/* Image Attachment (if any) */}
                        {msg.imageUrl && (
                          <div className="mb-2 overflow-hidden rounded-xl bg-muted/40 max-w-sm">
                            <img
                              src={msg.imageUrl}
                              alt="Attachment"
                              draggable={false}
                              className="w-full h-auto object-cover max-h-72 rounded-xl cursor-pointer hover:opacity-95 transition-opacity select-none"
                              onClick={() => window.open(msg.imageUrl, "_blank")}
                            />
                          </div>
                        )}

                        {/* Card Views: Blood Request, Matched Donors, Poll, DIU Notice, Broadcast or Text */}
                        {msg.isSystemNotice && msg.noticeType === "moderation" ? (
                          <div className="flex items-start gap-2 text-rose-600 dark:text-rose-300 text-xs py-1">
                            <ShieldAlert className="h-4 w-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                            <p className="leading-relaxed font-medium">{msg.text}</p>
                          </div>
                        ) : msg.noticeData ? (
                          <CommunityNoticeCard
                            notice={msg.noticeData}
                            views={(msg.noticeData.view_counter || 0) + (noticeViews[msg.noticeData.id] || 0)}
                            onOpenDetail={() => handleOpenNoticeDetail(msg.noticeData)}
                          />
                        ) : msg.broadcastData ? (
                          <CommunityBroadcastCard
                            broadcast={msg.broadcastData}
                            onOpenDetail={() => {
                              setSelectedNoticeDetail({
                                id: msg.broadcastData.id,
                                title: msg.broadcastData.title,
                                slug: "",
                                view_counter: 0,
                                notice_category: "Broadcast",
                                department: "Campus Alert",
                                create_at: new Date(msg.broadcastData.createdAt).toLocaleDateString([], {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                }),
                                article_content: `<div class="space-y-3"><p class="text-base">${(msg.broadcastData.message || "").replace(/\n/g, '<br/>')}</p>${msg.broadcastData.link ? `<p><a href="${msg.broadcastData.link}" target="_blank" class="text-primary underline font-bold">Open Attachment Link</a></p>` : ''}</div>`,
                                noticeFiles: msg.broadcastData.link ? [{ id: 1, file_title: "Attached Document", file_name: msg.broadcastData.link }] : [],
                              });
                            }}
                          />
                        ) : msg.bloodRequest ? (
                          <CommunityBloodCard data={msg.bloodRequest} />
                        ) : msg.botData?.matchedDonors ? (
                          <MatchedDonorsCard
                            bloodGroup={msg.botData.bloodGroup || ""}
                            donors={msg.botData.matchedDonors}
                          />
                        ) : msg.poll ? (
                          <CommunityPollCard
                            poll={msg.poll}
                            currentUserId={user?.uid}
                            onVote={(optId) => votePoll(selectedTopicId!, msg.id, optId)}
                          />
                        ) : (
                          <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words select-none pointer-events-auto">
                            {msg.text}
                          </p>
                        )}

                        {/* Message Reactions Pills */}
                        {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 mt-2.5 mb-0.5">
                            {Object.entries(msg.reactions).map(([emoji, uids]) => {
                              const isMyReaction = user && Array.isArray(uids) && uids.includes(user.uid);
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleReaction(selectedTopicId!, msg.id, emoji);
                                  }}
                                  className={`px-2.5 py-0.5 rounded-full text-xs flex items-center gap-1 border transition-all ${
                                    isMyReaction
                                      ? "bg-primary/20 border-primary text-primary font-bold shadow-xs scale-105"
                                      : "bg-muted/50 hover:bg-muted border-border/50 text-muted-foreground hover:text-foreground"
                                  }`}
                                  title={`Reacted by ${uids.length} member(s)`}
                                >
                                  <span>{emoji}</span>
                                  <span className="text-[10px] font-bold">{uids.length}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Message Meta: Time & Checkmark */}
                        <div className="flex items-center justify-end gap-1 mt-1 -mb-0.5 select-none text-[11px]">
                          <span className={isMyMessage ? "text-primary-foreground/75" : "text-muted-foreground"}>
                            {formatTelegramTime(msg.createdAt)}
                          </span>
                          {isMyMessage && <CheckCheck className="h-3.5 w-3.5 text-primary-foreground" />}
                        </div>
                      </div>

                      {/* Right Avatar for My Own Messages */}
                      {isMyMessage && (
                        <Avatar className="w-8 h-8 rounded-full overflow-hidden shrink-0 self-end mb-0.5 shadow-xs border border-primary/30 ring-2 ring-background">
                          <AvatarImage src={avatarUrl} alt="Me" />
                          <AvatarFallback className="text-[10px] font-bold bg-primary text-primary-foreground">
                            ME
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Floating Scroll to Bottom Button */}
            <AnimatePresence>
              {showScrollBottom && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: 10 }}
                  transition={{ duration: 0.15 }}
                  className="absolute bottom-24 right-4 sm:right-6 z-30"
                >
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })}
                          className="w-10 h-10 rounded-full bg-card/90 dark:bg-card/85 backdrop-blur-xl border border-border/70 shadow-lift hover:scale-105 active:scale-95 cursor-pointer"
                        >
                          <ChevronDown className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="left">
                        <p className="text-xs">Scroll to latest</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Reply Dock (above input bar) */}
            {replyTarget && (
              <div className="bg-card/90 dark:bg-card/60 backdrop-blur-xl border-t border-border/40 px-4 py-2 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-1 h-8 rounded-full bg-primary" />
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold text-primary leading-none mb-0.5">
                      Replying to {replyTarget.userName}
                    </p>
                    <p className="text-[12px] text-muted-foreground truncate leading-tight">
                      {replyTarget.text}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="p-1 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/60 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Bottom Input Dock */}
            <div className="shrink-0 bg-card/85 dark:bg-card/40 backdrop-blur-2xl border-t border-border/40 px-3 sm:px-6 py-3 relative">
              {/* Case 1: User is restricted by Admin */}
              {restriction && !isAdmin ? (
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="h-5 w-5 text-rose-500 shrink-0" />
                    <div>
                      <p className="text-xs font-bold leading-tight">You are restricted from posting</p>
                      <p className="text-[11px] opacity-80 leading-tight mt-0.5">
                        {restriction.restrictedUntil === -1
                          ? "Permanently restricted by an admin"
                          : `Restricted until ${new Date(restriction.restrictedUntil).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}`}
                        {restriction.reason ? ` • Reason: ${restriction.reason}` : ""}
                      </p>
                    </div>
                  </div>
                </div>
              ) : activeTopic.isLocked && !isAdmin ? (
                /* Case 2: Topic is locked (bypassed for admins) */
                <div className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-muted/50 text-muted-foreground text-xs font-medium border border-border/50">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <span>Only administrators and moderators can post in this topic.</span>
                </div>
              ) : !user ? (
                /* Case 3: User is not logged in */
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl bg-card border border-border/60 shadow-xs">
                  <div className="flex items-center gap-2.5 text-left">
                    <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-primary shrink-0">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-foreground leading-tight">
                        {selectedTopicId === "blood-donate" ? "জরুরি রক্ত রিকোয়েস্ট পাঠাতে সাইন ইন করুন" : "Join the Discussion"}
                      </p>
                      <p className="text-[11px] text-muted-foreground leading-tight">
                        {selectedTopicId === "blood-donate"
                          ? "রক্তের আবেদন পোস্ট করতে এবং ক্যাম্পাস ডোনারদের এলার্ট পাঠাতে DIU গুগল একাউন্ট প্রয়োজন।"
                          : "Sign in with your university Google account (@diu.edu.bd) to send messages."}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={loginWithGoogle}
                    className="w-full sm:w-auto px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs shrink-0 cursor-pointer"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign in with DIU Email</span>
                  </button>
                </div>
              ) : !isAuthorized && !isAdmin ? (
                /* Case 4: User is logged in with an unapproved email */
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                  <div className="flex items-center gap-2.5 text-left">
                    <AlertCircle className="h-5 w-5 text-amber-500 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-amber-900 dark:text-amber-200 leading-tight">
                        Posting Restricted
                      </p>
                      <p className="text-[11px] text-amber-700 dark:text-amber-300/80 leading-tight mt-0.5">
                        Your account ({user.email}) is not a verified @diu.edu.bd or @daffodilvarsity.edu.bd email.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={loginWithGoogle}
                    className="w-full sm:w-auto px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer"
                  >
                    Switch Account
                  </button>
                </div>
              ) : (
                /* Case 5: Authorized User or Admin */
                <div className="flex flex-col gap-2">
                  {/* Admin Broadcast Notice in locked topics */}
                  {activeTopic.isLocked && isAdmin && (
                    <div className="flex items-center justify-center gap-2 py-1 px-3 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold border border-amber-500/30">
                      <span>👑 Administrator Broadcast Mode: You have posting privileges in this locked topic.</span>
                    </div>
                  )}

                  {/* SPECIAL DOCK FOR /community/blood-donate */}
                  {selectedTopicId === "blood-donate" ? (
                    <div className="w-full flex flex-col items-center py-1 sm:py-2">
                      <button
                        type="button"
                        onClick={() => setIsBloodModalOpen(true)}
                        className="w-full max-w-xl py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 hover:from-red-500 hover:via-rose-500 hover:to-red-500 active:scale-[0.99] text-white font-bold text-base shadow-xl shadow-rose-600/30 hover:shadow-rose-600/50 transition-all flex items-center justify-center gap-3 border border-red-400/40 relative overflow-hidden group cursor-pointer"
                      >
                        <span className="absolute inset-0 bg-white/15 transform -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
                        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0 animate-pulse">
                          <HeartPulse className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex flex-col items-start text-left sm:flex-row sm:items-center sm:gap-2.5">
                          <span className="text-base sm:text-lg font-extrabold tracking-wide">
                            জরুরি রক্তের আবেদন করুন
                          </span>
                          <span className="text-xs text-rose-100 font-semibold bg-black/20 px-2.5 py-0.5 rounded-full border border-white/10">
                            Emergency Blood Request
                          </span>
                        </div>
                        <Sparkles className="h-5 w-5 text-rose-200 ml-auto hidden sm:block animate-pulse" />
                      </button>
                      <p className="text-[11px] sm:text-xs text-muted-foreground mt-2 text-center flex items-center justify-center gap-1.5 font-medium">
                        <HeartPulse className="h-3.5 w-3.5 text-red-500 shrink-0 animate-pulse" />
                        <span>আবেদন করলে তাৎক্ষণিকভাবে সকল সাবস্ক্রাইবারদের কাছে Firebase পুশ নোটিফিকেশন পৌঁছে যাবে এবং চ্যাটে পোস্ট হবে</span>
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Image attachment preview chip if selected */}
                      {imagePreview && (
                        <div className="flex items-center gap-2 p-2 bg-muted/60 rounded-xl border border-border/50 max-w-xs">
                          <img src={imagePreview} alt="Preview" className="w-12 h-12 object-cover rounded-lg" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold text-foreground truncate">{selectedFile?.name}</p>
                            <p className="text-[10px] text-muted-foreground">Ready to send</p>
                          </div>
                          <button
                            onClick={handleClearImage}
                            className="p-1 hover:bg-muted text-muted-foreground hover:text-foreground rounded-full"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}

                      {/* Full Emoji Picker Popover */}
                      <AnimatePresence>
                        {showEmojiPicker && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            transition={{ duration: 0.15 }}
                            className="absolute bottom-full mb-2 left-2 sm:left-4 z-40 max-w-[calc(100vw-1rem)]"
                          >
                            <TelegramEmojiPicker
                              onSelectEmoji={(emoji) => insertEmoji(emoji)}
                              onClose={() => setShowEmojiPicker(false)}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Content Safety Warning Badge */}
                      {inputSafetyWarning && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-medium animate-in fade-in slide-in-from-bottom-1 duration-200 shadow-xs">
                          <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                          <span className="flex-1 leading-tight">{inputSafetyWarning.message}</span>
                        </div>
                      )}

                      {/* Main Input Row */}
                      <div className="flex items-center gap-2">
                        {/* Paperclip File Picker */}
                        <input
                          type="file"
                          ref={fileInputRef}
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => fileInputRef.current?.click()}
                                className="h-9 w-9 text-muted-foreground hover:text-foreground rounded-xl shrink-0"
                                disabled={isUploading || isSending}
                              >
                                <Paperclip className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">
                              <p className="text-xs">Attach image</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        {/* Emoji Toggle */}
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant={showEmojiPicker ? "secondary" : "ghost"}
                                size="icon"
                                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                className="h-9 w-9 rounded-xl shrink-0"
                              >
                                <Smile className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">
                              <p className="text-xs">Emoji & stickers</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        {/* Poll Button */}
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setIsPollModalOpen(true)}
                                className="h-9 w-9 text-muted-foreground hover:text-primary rounded-xl shrink-0"
                                disabled={isUploading || isSending}
                              >
                                <BarChart3 className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top">
                              <p className="text-xs">Create poll</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        {/* Text Input Pill */}
                        <div className="flex-1 min-w-0">
                          <Input
                            type="text"
                            value={inputText}
                            onChange={(e) => {
                              setInputText(e.target.value);
                              if (selectedTopicId) {
                                setTypingStatus(selectedTopicId, true);
                                if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
                                typingTimerRef.current = setTimeout(() => {
                                  setTypingStatus(selectedTopicId, false);
                                }, 2500);
                              }
                            }}
                            onKeyDown={handleKeyDown}
                            placeholder={replyTarget ? `Reply to ${replyTarget.userName}...` : "Write a message..."}
                            disabled={isSending || isUploading}
                            className="h-10 text-xs sm:text-sm rounded-2xl bg-muted/40 border-border/50 focus-visible:ring-primary/40 focus-visible:border-primary/50 px-4 placeholder:text-muted-foreground"
                          />
                        </div>

                        {/* Send Button */}
                        <Button
                          type="button"
                          size="icon"
                          onClick={handleSend}
                          disabled={isSending || isUploading || (!inputText.trim() && !selectedFile)}
                          className="h-10 w-10 rounded-2xl shadow-md shrink-0 cursor-pointer"
                        >
                          {isSending || isUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4 ml-0.5" />
                          )}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Desktop Bento Empty State */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
            {/* Ambient Multi-layer Glow */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[500px] h-[500px] bg-gradient-to-tr from-primary/15 via-rose-500/10 to-indigo-500/10 rounded-full blur-[140px]" />
            </div>

            {/* Premium Bento Card */}
            <Card className="relative max-w-lg w-full p-6 sm:p-8 rounded-3xl bg-card/85 dark:bg-card/40 backdrop-blur-2xl border-border/60 shadow-lift flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-300">
              {/* Badge */}
              <Badge variant="outline" className="px-3.5 py-1.5 rounded-full bg-primary/10 border-primary/20 text-primary text-xs font-bold mb-4 gap-1.5">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>DIU Sync Community Hub</span>
              </Badge>

              {/* Title & Description */}
              <CardTitle className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight mb-2">
                Join the Campus Conversation
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-sm mb-6">
                Connect with Daffodil International University students and faculty in real-time. Pick a channel below to get started:
              </CardDescription>

              {/* 3 Interactive Quick Launch Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full mb-6">
                {/* 1. Main Chat */}
                <button
                  type="button"
                  onClick={() => {
                    const t = topics.find((item) => item.id === "main-chat") || topics[0];
                    if (t) handleSelectTopic(t);
                  }}
                  className="p-3.5 rounded-2xl bg-muted/40 hover:bg-primary/10 border border-border/50 hover:border-primary/40 text-left transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                      Main Chat
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-tight">
                      Campus discussions & queries
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold text-primary mt-2.5 inline-flex items-center gap-1">
                    Open <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </button>

                {/* 2. Blood Alert */}
                <button
                  type="button"
                  onClick={() => {
                    const t = topics.find((item) => item.id === "blood-donate") || topics[0];
                    if (t) handleSelectTopic(t);
                  }}
                  className="p-3.5 rounded-2xl bg-muted/40 hover:bg-rose-500/10 border border-border/50 hover:border-rose-500/40 text-left transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform relative">
                      <HeartPulse className="w-5 h-5 animate-pulse" />
                      <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    </div>
                    <p className="text-xs font-bold text-foreground group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                      Blood Alert
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-tight">
                      Emergency blood requests
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 mt-2.5 inline-flex items-center gap-1">
                    Emergency <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </button>

                {/* 3. Announcements */}
                <button
                  type="button"
                  onClick={() => {
                    const t = topics.find((item) => item.id === "announcement") || topics[0];
                    if (t) handleSelectTopic(t);
                  }}
                  className="p-3.5 rounded-2xl bg-muted/40 hover:bg-amber-500/10 border border-border/50 hover:border-amber-500/40 text-left transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-foreground group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                      Announcements
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-tight">
                      Official DIU notices & news
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-2.5 inline-flex items-center gap-1">
                    View <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </button>
              </div>

              {/* Feature Highlights Bento Row */}
              <div className="grid grid-cols-3 gap-2 w-full pt-4 border-t border-border/40 text-[11px]">
                <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/20">
                  <span className="font-bold text-foreground">Verified</span>
                  <span className="text-[10px] text-muted-foreground">DIU Mail Only</span>
                </div>
                <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/20">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">Live</span>
                  <span className="text-[10px] text-muted-foreground">Instant Sync</span>
                </div>
                <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/20">
                  <span className="font-bold text-foreground">Interactive</span>
                  <span className="text-[10px] text-muted-foreground">Polls & Blood</span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* =========================================================================
          MESSAGE CONTEXT MENU (Desktop Right-Click + Mobile Long-Press)
         ========================================================================= */}
      <AnimatePresence>
        {messageContextMenu.isOpen && messageContextMenu.message && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.12 }}
            style={{ left: messageContextMenu.x, top: messageContextMenu.y }}
            className="fixed z-50 w-56 bg-card/95 backdrop-blur-2xl border border-border/60 text-foreground rounded-2xl shadow-lift p-1.5 flex flex-col divide-y divide-border/40 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Quick Emoji Reactions */}
            <div className="px-1.5 py-1 flex items-center justify-between gap-1 bg-muted/60 rounded-xl mb-1 border border-border/30">
              {["👍", "❤️", "🔥", "🩸", "👏", "😂", "🎉"].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    if (selectedTopicId && messageContextMenu.message) {
                      toggleReaction(selectedTopicId, messageContextMenu.message.id, emoji);
                      closeMessageContextMenu();
                    }
                  }}
                  className="p-1 hover:scale-125 transition-transform text-sm select-none rounded-lg hover:bg-muted"
                  title={`React ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Header with Sender info */}
            <div className="px-2.5 py-1.5 text-xs text-muted-foreground">
              <p className="font-bold text-foreground truncate">{messageContextMenu.message.userName}</p>
              <p className="text-[10px] truncate opacity-80">{messageContextMenu.message.userEmail}</p>
            </div>

            <div className="py-1 flex flex-col gap-0.5">
              {/* Reply */}
              <button
                type="button"
                onClick={() => handleReplyToMessage(messageContextMenu.message!)}
                className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-foreground hover:bg-muted/70 rounded-xl transition-colors text-left"
              >
                <Reply className="h-4 w-4 text-primary" />
                <span>Reply</span>
              </button>

              {/* Copy Text */}
              {messageContextMenu.message.text && (
                <button
                  type="button"
                  onClick={() => handleCopyMessageText(messageContextMenu.message!.text)}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-foreground hover:bg-muted/70 rounded-xl transition-colors text-left"
                >
                  <Copy className="h-4 w-4 text-muted-foreground" />
                  <span>Copy Text</span>
                </button>
              )}

              {/* Pin / Unpin message (Admins) */}
              {isAdmin && selectedTopicId && (
                <button
                  type="button"
                  onClick={async () => {
                    const msg = messageContextMenu.message!;
                    closeMessageContextMenu();
                    if (activeTopic?.pinnedMessageId === msg.id) {
                      await unpinTopicMessage(selectedTopicId);
                    } else {
                      await pinTopicMessage(selectedTopicId, msg.id, msg.text || "Attached Media", msg.userName);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-foreground hover:bg-muted/70 rounded-xl transition-colors text-left"
                >
                  <Pin className={`h-4 w-4 ${activeTopic?.pinnedMessageId === messageContextMenu.message.id ? "text-amber-500 fill-amber-500" : "text-amber-500"}`} />
                  <span>{activeTopic?.pinnedMessageId === messageContextMenu.message.id ? "Unpin Message" : "Pin Message to Topic"}</span>
                </button>
              )}
            </div>

            {/* Actions for Author or Admin */}
            {(isAdmin || (user && user.uid === messageContextMenu.message.userId)) && (
              <div className="py-1 flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => handleDeleteFromContext(messageContextMenu.message!)}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300 rounded-xl transition-colors text-left font-medium"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Message</span>
                </button>
              </div>
            )}

            {/* Admin Restriction Tools (Time-wise mute / timeout) */}
            {isAdmin && user && user.uid !== messageContextMenu.message.userId && (
              <div className="pt-1 flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => handleOpenRestrictModal(messageContextMenu.message!)}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 rounded-xl transition-colors text-left font-semibold"
                >
                  <Clock className="h-4 w-4" />
                  <span>Restrict User...</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          TOPIC CONTEXT MENU FOR ADMINS (Pin, Lock, Private, Delete)
         ========================================================================= */}
      <AnimatePresence>
        {topicContextMenu.isOpen && topicContextMenu.topic && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.12 }}
            style={{ left: topicContextMenu.x, top: topicContextMenu.y }}
            className="fixed z-50 w-56 bg-card/95 backdrop-blur-2xl border border-border/60 text-foreground rounded-2xl shadow-lift p-1.5 flex flex-col divide-y divide-border/40 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Topic Title Header */}
            <div className="px-2.5 py-1.5 text-xs text-muted-foreground">
              <p className="font-bold text-foreground truncate flex items-center gap-2">
                <TopicSvgIcon icon={topicContextMenu.topic.icon} size="sm" />
                <span>{topicContextMenu.topic.title}</span>
              </p>
              {isAdmin && (
                <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-0.5">👑 Administrator Controls</p>
              )}
            </div>

            {/* User Option: Mute / Unmute Notifications */}
            <div className="py-1 flex flex-col gap-0.5">
              <button
                type="button"
                onClick={() => {
                  const t = topicContextMenu.topic!;
                  closeTopicContextMenu();
                  toggleMuteTopic(t.id);
                }}
                className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-foreground hover:bg-muted/70 rounded-xl transition-colors text-left font-medium"
              >
                {isTopicMuted(topicContextMenu.topic.id) ? (
                  <>
                    <Bell className="h-4 w-4 text-emerald-500" />
                    <span>Unmute Notifications</span>
                  </>
                ) : (
                  <>
                    <BellOff className="h-4 w-4 text-amber-500" />
                    <span>Mute Notifications</span>
                  </>
                )}
              </button>
            </div>

            {/* Admin Controls */}
            {isAdmin && (
              <div className="py-1 flex flex-col gap-0.5">
                {/* Pin / Unpin */}
                <button
                  type="button"
                  onClick={async () => {
                    const t = topicContextMenu.topic!;
                    closeTopicContextMenu();
                    await togglePinTopic(t);
                  }}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-foreground hover:bg-muted/70 rounded-xl transition-colors text-left"
                >
                  <Pin className={`h-4 w-4 ${topicContextMenu.topic.isPinned ? "fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400" : "text-muted-foreground"}`} />
                  <span>{topicContextMenu.topic.isPinned ? "Unpin Topic" : "Pin Topic to Top"}</span>
                </button>

                {/* Lock / Unlock */}
                <button
                  type="button"
                  onClick={async () => {
                    const t = topicContextMenu.topic!;
                    closeTopicContextMenu();
                    await toggleLockTopic(t);
                  }}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-foreground hover:bg-muted/70 rounded-xl transition-colors text-left"
                >
                  {topicContextMenu.topic.isLocked ? (
                    <>
                      <Unlock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Unlock (Allow Member Posts)</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <span>Lock (Admin Broadcast Only)</span>
                    </>
                  )}
                </button>

                {/* Public / Private */}
                <button
                  type="button"
                  onClick={async () => {
                    const t = topicContextMenu.topic!;
                    closeTopicContextMenu();
                    await togglePrivateTopic(t);
                  }}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-foreground hover:bg-muted/70 rounded-xl transition-colors text-left"
                >
                  {topicContextMenu.topic.isPrivate ? (
                    <>
                      <Eye className="h-4 w-4 text-primary" />
                      <span>Make Public (All Students)</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <span>Make Private (Admins Only)</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Delete Topic (Admin only) */}
            {isAdmin && (
              <div className="pt-1 flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={async () => {
                    const t = topicContextMenu.topic!;
                    closeTopicContextMenu();
                    if (confirm(`Are you sure you want to delete topic "${t.title}" and its messages?`)) {
                      await deleteTopic(t.id, t.title);
                      if (selectedTopicId === t.id) {
                        setSelectedTopicId(null);
                      }
                    }
                  }}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors text-left font-semibold"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Topic</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          CREATE NEW TOPIC MODAL (Admin Only)
         ========================================================================= */}
      <Dialog
        open={newTopicModal.isOpen}
        onOpenChange={(open) => {
          if (!open) {
            setShowTopicEmojiPicker(false);
          }
          setNewTopicModal((prev) => ({ ...prev, isOpen: open }));
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar p-6 rounded-3xl border-border/60 bg-card text-foreground">
          <DialogHeader className="space-y-1.5 pb-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/15 flex items-center justify-center text-primary shrink-0">
                <Layers className="h-5 w-5" />
              </div>
              <div className="text-left">
                <DialogTitle className="text-lg font-bold">Create New Topic</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Add a discussion category to the DIU Community
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Title & Icon Inputs */}
          <div className="space-y-4 my-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                Topic Title *
              </Label>
              <Input
                type="text"
                value={newTopicModal.title}
                onChange={(e) =>
                  setNewTopicModal((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g. Blood Donation, Midterm Resources, Career"
                className="h-10 text-sm rounded-xl bg-muted/40 border-border/50 focus-visible:ring-primary/40"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                Topic SVG Icon
              </Label>

              {/* Selected Icon Highlight Preview */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-muted/40 border border-border/50">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${getTopicIconDef(newTopicModal.icon).bgClass}`}>
                  <TopicSvgIcon icon={newTopicModal.icon} size="lg" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">{getTopicIconDef(newTopicModal.icon).name}</p>
                  <p className="text-[11px] text-muted-foreground">Vector SVG Channel Icon</p>
                </div>
              </div>

              {/* SVG Icon Selector Grid */}
              <div className="grid grid-cols-4 gap-2 max-h-44 overflow-y-auto custom-scrollbar p-1">
                {TOPIC_SVG_ICONS.map((item) => {
                  const IconComp = item.icon;
                  const isSelected = newTopicModal.icon === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setNewTopicModal((prev) => ({ ...prev, icon: item.id }))}
                      className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 border transition-all text-center cursor-pointer ${
                        isSelected
                          ? "bg-primary/15 border-primary text-primary scale-105 shadow-xs"
                          : "bg-muted/40 border-border/40 hover:bg-muted/70 hover:border-primary/40"
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${item.bgClass}`}>
                        <IconComp className={`w-4 h-4 ${item.colorClass}`} />
                      </div>
                      <span className="text-[10px] font-semibold text-foreground truncate w-full">
                        {item.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                Description
              </Label>
              <Input
                type="text"
                value={newTopicModal.description}
                onChange={(e) =>
                  setNewTopicModal((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Brief info about this topic"
                className="h-10 text-sm rounded-xl bg-muted/40 border-border/50 focus-visible:ring-primary/40"
              />
            </div>
          </div>

          {/* Toggles (Pinned, Locked, Private) */}
          <div className="space-y-2.5 my-2 p-3.5 rounded-2xl bg-muted/40 border border-border/50 text-xs text-foreground">
            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <Pin className="h-4 w-4 text-amber-500" />
                <span className="font-medium">Pin to top of topic list</span>
              </div>
              <input
                type="checkbox"
                checked={newTopicModal.isPinned}
                onChange={(e) =>
                  setNewTopicModal((prev) => ({ ...prev, isPinned: e.target.checked }))
                }
                className="rounded accent-primary w-4 h-4 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-rose-500" />
                <span className="font-medium">Lock topic (Only admins can post)</span>
              </div>
              <input
                type="checkbox"
                checked={newTopicModal.isLocked}
                onChange={(e) =>
                  setNewTopicModal((prev) => ({ ...prev, isLocked: e.target.checked }))
                }
                className="rounded accent-primary w-4 h-4 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <EyeOff className="h-4 w-4 text-purple-500" />
                <span className="font-medium">Private topic (Only admins can view)</span>
              </div>
              <input
                type="checkbox"
                checked={newTopicModal.isPrivate}
                onChange={(e) =>
                  setNewTopicModal((prev) => ({ ...prev, isPrivate: e.target.checked }))
                }
                className="rounded accent-primary w-4 h-4 cursor-pointer"
              />
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setShowTopicEmojiPicker(false);
                setNewTopicModal((prev) => ({ ...prev, isOpen: false }));
              }}
              className="rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateNewTopic}
              className="rounded-xl text-xs font-bold gap-1.5 shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Create Topic</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          RESTRICTION MODAL (Admin Time-Wise Mute/Ban)
         ========================================================================= */}
      <Dialog
        open={restrictModal.isOpen && Boolean(restrictModal.targetUser)}
        onOpenChange={(open) => setRestrictModal((prev) => ({ ...prev, isOpen: open }))}
      >
        <DialogContent className="sm:max-w-md p-6 rounded-3xl border-border/60 bg-card text-foreground">
          <DialogHeader className="space-y-1.5 pb-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 flex items-center justify-center text-amber-500 shrink-0">
                <UserX className="h-5 w-5" />
              </div>
              <div className="text-left">
                <DialogTitle className="text-lg font-bold">Restrict User</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground truncate max-w-[260px]">
                  {restrictModal.targetUser?.userName} ({restrictModal.targetUser?.userEmail})
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Time Duration Selection */}
          <div className="space-y-2.5 my-2">
            <Label className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
              Restriction Duration
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "1 Hour", value: 60 },
                { label: "24 Hours (1 Day)", value: 1440 },
                { label: "7 Days", value: 10080 },
                { label: "Permanent Ban", value: -1 },
                { label: "Lift Restriction (Unmute)", value: 0 },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    setRestrictModal((prev) => ({ ...prev, durationMinutes: option.value }))
                  }
                  className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-left cursor-pointer ${
                    restrictModal.durationMinutes === option.value
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : option.value === 0
                      ? "bg-muted/40 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                      : "bg-muted/40 text-muted-foreground border-border/40 hover:text-foreground hover:bg-muted/70"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reason */}
          <div className="space-y-1.5 my-2">
            <Label className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
              Reason (Optional)
            </Label>
            <Input
              type="text"
              value={restrictModal.reason}
              onChange={(e) =>
                setRestrictModal((prev) => ({ ...prev, reason: e.target.value }))
              }
              placeholder="e.g. Spam, offensive language, or rule violation"
              className="h-10 text-sm rounded-xl bg-muted/40 border-border/50 focus-visible:ring-primary/40"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setRestrictModal((prev) => ({ ...prev, isOpen: false }))}
              className="rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleApplyRestriction}
              variant={restrictModal.durationMinutes === 0 ? "outline" : "default"}
              className={`rounded-xl text-xs font-bold transition-all shadow-md ${
                restrictModal.durationMinutes === 0
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white border-transparent"
                  : ""
              }`}
            >
              {restrictModal.durationMinutes === 0 ? "Lift Restriction" : "Apply Restriction"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Emergency Blood Request Modal */}
      {selectedTopicId && (
        <CommunityBloodModal
          isOpen={isBloodModalOpen}
          onClose={() => setIsBloodModalOpen(false)}
          onSubmit={async (data) => {
            return await sendBloodRequest(selectedTopicId, data);
          }}
        />
      )}

      {/* Community Poll Modal */}
      {selectedTopicId && (
        <CommunityPollModal
          isOpen={isPollModalOpen}
          onClose={() => setIsPollModalOpen(false)}
          onSubmit={async (question, options) => {
            return await sendPoll(selectedTopicId, question, options);
          }}
        />
      )}

      {/* Notice Detail Responsive Dialog (Light & Dark Mode 100% adapted) */}
      <Dialog
        open={Boolean(selectedNoticeDetail)}
        onOpenChange={(open) => !open && setSelectedNoticeDetail(null)}
      >
        <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-hidden flex flex-col p-0 rounded-3xl border-border/60 bg-card text-foreground shadow-2xl">
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-border/50 bg-muted/20 shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold text-primary mb-2">
              <Bell className="w-4 h-4 animate-pulse" />
              <span>DIU Official Academic Notice</span>
              {selectedNoticeDetail?.create_at && (
                <>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-muted-foreground flex items-center gap-1 font-normal">
                    <Calendar className="w-3.5 h-3.5" />
                    {selectedNoticeDetail.create_at}
                  </span>
                </>
              )}
            </div>
            <DialogTitle className="text-base sm:text-xl font-extrabold text-foreground leading-snug">
              {selectedNoticeDetail?.title}
            </DialogTitle>
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
              {selectedNoticeDetail?.department && (
                <Badge variant="secondary" className="gap-1 font-semibold">
                  <Building2 className="w-3 h-3 text-sky-500" />
                  <span>{selectedNoticeDetail.department}</span>
                </Badge>
              )}
              {selectedNoticeDetail?.notice_category && (
                <Badge variant="outline" className="gap-1 font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
                  <FolderOpen className="w-3 h-3 text-amber-500" />
                  <span>{selectedNoticeDetail.notice_category}</span>
                </Badge>
              )}
              {selectedNoticeDetail && (
                <Badge variant="outline" className="gap-1 font-semibold ml-auto text-muted-foreground">
                  <Eye className="w-3 h-3 text-primary" />
                  <span>
                    {(selectedNoticeDetail.view_counter || 0) + (noticeViews[selectedNoticeDetail.id] || 0)} views
                  </span>
                </Badge>
              )}
            </div>
          </div>

          {/* Body Content */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 custom-scrollbar space-y-4">
            {loadingNoticeDetail ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-xs font-medium">Loading notice details from DIU server...</p>
              </div>
            ) : selectedNoticeDetail?.article_content ? (
              <div
                className="notice-article-content text-foreground text-sm leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: cleanNoticeHtml(selectedNoticeDetail.article_content),
                }}
              />
            ) : (
              <div className="text-center py-12 text-muted-foreground text-xs">
                No description provided in this notice. Please check attachments below.
              </div>
            )}

            {/* Attached Documents */}
            {selectedNoticeDetail?.noticeFiles && selectedNoticeDetail.noticeFiles.length > 0 && (
              <div className="mt-6 pt-4 border-t border-border/50 space-y-2">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-primary" />
                  <span>Attached Documents & Routine ({selectedNoticeDetail.noticeFiles.length})</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedNoticeDetail.noticeFiles.map((file) => (
                    <a
                      key={file.id}
                      href={file.file_name}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-muted/40 hover:bg-muted/70 border border-border/50 text-xs transition-all group/file cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 group-hover/file:bg-primary group-hover/file:text-primary-foreground transition-colors">
                          <FileText className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-foreground truncate">
                          {file.file_title}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-bold text-primary shrink-0">
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-3.5 sm:p-4 border-t border-border/50 bg-muted/20 flex items-center justify-between gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (typeof window !== "undefined" && selectedNoticeDetail) {
                  navigator.clipboard.writeText(
                    `https://daffodilvarsity.edu.bd/notice/${selectedNoticeDetail.slug}`
                  );
                  toast.success("Notice link copied to clipboard");
                }
              }}
              className="rounded-xl text-xs font-semibold gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Link</span>
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedNoticeDetail(null)}
                className="rounded-xl text-xs font-semibold"
              >
                Close
              </Button>
              {selectedNoticeDetail?.slug && (
                <Button
                  type="button"
                  size="sm"
                  asChild
                  className="rounded-xl text-xs font-bold gap-1.5 shadow-sm"
                >
                  <a
                    href={`https://daffodilvarsity.edu.bd/notice/${selectedNoticeDetail.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Open on DIU Portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
