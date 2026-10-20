"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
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
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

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

  // Filter messages for display (privacy filter & in-chat search)
  const displayMessages = useMemo(() => {
    let list = messages;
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
      if (m.bloodRequest) {
        if (m.bloodRequest.bloodGroup.toLowerCase().includes(q)) return true;
        if (m.bloodRequest.hospital.toLowerCase().includes(q)) return true;
        if (m.bloodRequest.patientIssue.toLowerCase().includes(q)) return true;
      }
      if (m.poll && m.poll.question.toLowerCase().includes(q)) return true;
      return false;
    });
  }, [messages, inChatSearch, user, isAdmin]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedTopicId]);

  // Filter topics based on search
  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) return topics;
    const q = searchQuery.toLowerCase();
    return topics.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.lastMessage && t.lastMessage.toLowerCase().includes(q))
    );
  }, [topics, searchQuery]);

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
      className="community-protected-view flex h-screen h-[100dvh] md:h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[#f0f2f5] dark:bg-[#0e1621] text-[#111827] dark:text-[#f5f5f5] font-sans select-none relative"
    >
      {/* =========================================================================
          LEFT COLUMN: TELEGRAM TOPICS SIDEBAR (Screenshot 1)
          - On Desktop (md:): Always visible (320px/360px).
          - On Mobile (< md): Visible ONLY when NO active topic is selected (/community).
         ========================================================================= */}
      <aside
        className={`w-full md:w-[320px] lg:w-[360px] shrink-0 border-r border-[#e5e7eb] dark:border-[#101921] bg-[#ffffff] dark:bg-[#17212b] flex flex-col h-full z-20 ${
          hasActiveTopic ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Sidebar Header (Screenshot 1 top bar) */}
        <div className="h-[58px] px-3.5 flex items-center justify-between border-b border-[#e5e7eb] dark:border-[#101921] shrink-0 bg-[#ffffff] dark:bg-[#17212b]">
          <div className="flex items-center gap-3">
            <Link
              href="/menu"
              className="p-1.5 -ml-1 text-[#6b7280] hover:text-[#111827] dark:text-[#708499] dark:hover:text-[#f5f5f5] rounded-full hover:bg-[#f3f4f6] dark:hover:bg-[#202b36] transition-colors"
              title="Back to DIU Sync Menu"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-[17px] font-bold leading-tight text-[#111827] dark:text-[#f5f5f5]">DIU Sync</h1>
              <p className="text-[13px] text-[#6b7280] dark:text-[#708499] leading-tight flex items-center gap-1.5">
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
                className="px-2.5 py-1.5 bg-[#2b5278] hover:bg-[#346290] text-white rounded-xl transition-colors flex items-center gap-1 text-xs font-bold shadow-sm"
                title="Create New Topic (Admin)"
              >
                <Plus className="h-4 w-4" />
                <span className="text-[11px]">New</span>
              </button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-[#708499] dark:hover:text-[#f5f5f5] dark:hover:bg-[#202b36] rounded-full transition-colors"
                  aria-label="Options"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 bg-white dark:bg-[#17212b] border-gray-200 dark:border-[#242f3d] text-gray-900 dark:text-[#f5f5f5] shadow-2xl rounded-xl p-1"
              >
                <div className="px-3 py-2 text-xs text-gray-500 dark:text-[#708499]">
                  {user ? (
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <img
                          src={getUserAvatarUrl(user.photoURL, user.email, user.displayName)}
                          alt="avatar"
                          className="w-7 h-7 rounded-full object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 dark:text-white truncate">{user.displayName || "User"}</p>
                          <p className="truncate text-[11px] opacity-80">{user.email}</p>
                        </div>
                      </div>
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 font-bold mt-0.5">
                          👑 Administrator
                        </span>
                      ) : isAuthorized ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                          <ShieldCheck className="h-3 w-3" /> DIU Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 font-bold mt-0.5">
                          <AlertCircle className="h-3 w-3" /> Not a DIU Email
                        </span>
                      )}
                    </div>
                  ) : (
                    <p>Not signed in</p>
                  )}
                </div>
                <DropdownMenuSeparator className="bg-gray-200 dark:bg-[#242f3d]" />
                {user ? (
                  <DropdownMenuItem
                    onClick={logout}
                    className="flex items-center gap-2 cursor-pointer text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-[#202b36] hover:text-rose-700 dark:hover:text-rose-300 rounded-lg text-xs font-semibold py-2"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onClick={loginWithGoogle}
                    className="flex items-center gap-2 cursor-pointer text-[#2481cc] dark:text-[#2ea6ff] hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg text-xs font-semibold py-2"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Sign In with DIU Email</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="bg-gray-200 dark:bg-[#242f3d]" />
                <DropdownMenuItem asChild>
                  <Link
                    href="/"
                    className="flex items-center gap-2 cursor-pointer text-gray-600 dark:text-[#708499] hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg text-xs py-2"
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
        <div className="px-3 py-2 shrink-0 border-b border-gray-100 dark:border-[#101921]/60">
          <div className="relative flex items-center bg-gray-100 dark:bg-[#242f3d] rounded-[22px] px-3.5 py-1.5 focus-within:ring-1 focus-within:ring-[#2481cc] transition-all">
            <Search className="h-4 w-4 text-gray-400 dark:text-[#708499] mr-2 shrink-0" />
            <input
              type="text"
              placeholder="Search topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-sm text-gray-900 dark:text-[#f5f5f5] placeholder-gray-400 dark:placeholder-[#708499] outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-gray-400 dark:text-[#708499] hover:text-gray-700 dark:hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Verification Alert Banner if Not Logged in or Non-DIU */}
        {!authLoading && !isAdmin && (!user || !isAuthorized) && (
          <div className="mx-2.5 my-2 p-2.5 rounded-xl bg-blue-50 dark:bg-[#202b36] border border-blue-200 dark:border-[#2b3a4a] text-xs shrink-0 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#2481cc] dark:text-[#2ea6ff] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-gray-900 dark:text-[#f5f5f5] leading-tight">
                DIU Email Required to Post
              </p>
              <p className="text-[10px] text-gray-600 dark:text-[#708499] leading-tight mt-0.5">
                Only <span className="text-[#2481cc] dark:text-[#2ea6ff] font-bold">@diu.edu.bd</span> &{" "}
                <span className="text-[#2481cc] dark:text-[#2ea6ff] font-bold">@daffodilvarsity.edu.bd</span> accounts can send messages.
              </p>
              <button
                onClick={loginWithGoogle}
                className="mt-2 w-full py-1.5 px-2 bg-[#2481cc] hover:bg-[#1e6fb3] dark:bg-[#2b5278] dark:hover:bg-[#346290] text-white text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in with Google</span>
              </button>
            </div>
          </div>
        )}

        {/* Real-time Topics List (Right-Click and Long-Press enabled for Admin) */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-[#101921]/20 custom-scrollbar">
          {topicsLoading ? (
            <div className="flex flex-col items-center justify-center h-40 text-gray-400 dark:text-[#708499]">
              <Loader2 className="h-6 w-6 animate-spin mb-2" />
              <p className="text-xs">Loading topics...</p>
            </div>
          ) : filteredTopics.length === 0 ? (
            <div className="text-center py-10 text-gray-400 dark:text-[#708499] text-xs">No topics found</div>
          ) : (
            filteredTopics.map((topic) => {
              const isSelected = selectedTopicId === topic.id;
              const previewText = topic.lastMessage || topic.description || "No messages yet";

              return (
                <div
                  key={topic.id}
                  onClick={() => handleSelectTopic(topic)}
                  onContextMenu={(e) => handleTopicContextMenu(e, topic)}
                  onTouchStart={(e) => handleTopicTouchStart(e, topic)}
                  onTouchMove={handleTopicTouchMove}
                  onTouchEnd={handleTopicTouchEnd}
                  className={`px-3 py-2.5 flex items-center gap-3 cursor-pointer select-none transition-colors duration-150 touch-pan-y ${
                    isSelected
                      ? "bg-[#e8f3fc] dark:bg-[#2b5278]"
                      : "hover:bg-gray-100 dark:hover:bg-[#202b36]"
                  }`}
                  title="Right-click or long-press for topic options (Mute/Unmute)"
                >
                  {/* Topic Icon Container */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-inner ${getTopicIconDef(topic.icon).bgClass}`}>
                    <TopicSvgIcon icon={topic.icon} size="md" />
                  </div>

                  {/* Topic Content & Real-time Last Message Preview */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 truncate">
                        <h2
                          className={`text-[15px] font-semibold truncate leading-tight ${
                            isSelected
                              ? "text-[#1d4ed8] dark:text-white font-bold"
                              : "text-gray-900 dark:text-[#f5f5f5]"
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
                            <BellOff className="h-3 w-3 text-gray-400 dark:text-[#708499]" />
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0 text-gray-400 dark:text-[#708499] text-[11px]">
                        {topic.isLocked ? (
                          <span title="Locked">
                            <Lock className="h-3 w-3 text-gray-400 dark:text-[#708499]" />
                          </span>
                        ) : (
                          <Check className="h-3.5 w-3.5 text-[#2481cc] dark:text-[#54a3e3]" />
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
                        className={`text-[13px] truncate leading-tight ${
                          isSelected ? "text-[#2563eb] dark:text-[#c2dbf2] font-medium" : "text-gray-500 dark:text-[#708499]"
                        }`}
                      >
                        {previewText}
                      </p>
                      {topic.isPinned && (
                        <Pin className="h-3.5 w-3.5 text-gray-400 dark:text-[#708499] shrink-0 fill-gray-400 dark:fill-[#708499]" />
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
        className={`flex-1 flex flex-col h-full bg-[#f0f2f5] dark:bg-[#0e1621] relative overflow-hidden ${
          !hasActiveTopic ? "hidden md:flex" : "flex"
        }`}
      >
        {activeTopic ? (
          <>
            {/* Chat Header (Screenshot 2 top bar) */}
            <div className="h-[58px] px-4 flex items-center justify-between border-b border-gray-200 dark:border-[#101921] bg-white dark:bg-[#17212b] shrink-0 z-10">
              <div className="flex items-center gap-3 min-w-0">
                {/* Mobile Back Button: Instantly goes back to topic list without reload */}
                <button
                  type="button"
                  onClick={handleBackToTopics}
                  className="md:hidden p-1.5 -ml-1 text-gray-500 hover:text-gray-900 dark:text-[#708499] dark:hover:text-[#f5f5f5] rounded-full hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors"
                  aria-label="Back to topics"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-inner ${getTopicIconDef(activeTopic.icon).bgClass}`}>
                  <TopicSvgIcon icon={activeTopic.icon} size="md" />
                </div>

                <div className="min-w-0">
                  <h2 className="text-[16px] font-bold text-gray-900 dark:text-[#f5f5f5] leading-tight truncate flex items-center gap-1.5">
                    <span>{activeTopic.title}</span>
                    {activeTopic.isLocked && <Lock className="h-3.5 w-3.5 text-gray-400 dark:text-[#708499]" />}
                    {activeTopic.isPrivate && (
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold">
                        Private
                      </span>
                    )}
                  </h2>
                  <p className="text-[12px] text-gray-500 dark:text-[#708499] leading-tight truncate">
                    {typingUsers.length > 0 ? (
                      <span className="text-[#2481cc] dark:text-[#2ea6ff] font-semibold flex items-center gap-1.5 animate-in fade-in duration-150">
                        <span className="inline-flex items-center gap-0.5">
                          <span className="w-1.5 h-1.5 bg-[#2481cc] dark:bg-[#2ea6ff] rounded-full animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-1.5 h-1.5 bg-[#2481cc] dark:bg-[#2ea6ff] rounded-full animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-1.5 h-1.5 bg-[#2481cc] dark:bg-[#2ea6ff] rounded-full animate-bounce" />
                        </span>
                        <span>{typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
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
                  className={`p-2 rounded-full transition-colors ${
                    showInChatSearch
                      ? "text-[#2481cc] bg-blue-50 dark:text-[#2ea6ff] dark:bg-[#202b36]"
                      : "text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-[#708499] dark:hover:text-[#f5f5f5] dark:hover:bg-[#202b36]"
                  }`}
                  title="Search in this topic"
                >
                  <Search className="h-4 w-4" />
                </button>

                {/* Topic-specific Notification Mute/Unmute */}
                <button
                  type="button"
                  onClick={() => selectedTopicId && toggleMuteTopic(selectedTopicId)}
                  className={`p-2 rounded-full transition-colors ${
                    selectedTopicId && isTopicMuted(selectedTopicId)
                      ? "text-amber-500 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400"
                      : "text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-[#708499] dark:hover:text-[#f5f5f5] dark:hover:bg-[#202b36]"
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
                  className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-[#708499] dark:hover:text-[#f5f5f5] dark:hover:bg-[#202b36] rounded-full transition-colors"
                  title={isSoundMuted ? "Unmute sound" : "Mute sound"}
                >
                  {isSoundMuted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4 text-[#2481cc] dark:text-[#2ea6ff]" />}
                </button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-[#708499] dark:hover:text-[#f5f5f5] rounded-full transition-colors"
                      aria-label="Topic options"
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-52 bg-white dark:bg-[#17212b] border-gray-200 dark:border-[#242f3d] text-gray-900 dark:text-[#f5f5f5] shadow-2xl rounded-xl p-1"
                  >
                    <DropdownMenuItem
                      onClick={() => selectedTopicId && toggleMuteTopic(selectedTopicId)}
                      className="text-xs cursor-pointer hover:bg-gray-100 dark:hover:bg-[#202b36] py-2 flex items-center gap-2"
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
                        toast.info(chatWallpaper === "doodle" ? "Wallpaper: Clean Mode" : "Wallpaper: Telegram Matrix Pattern");
                      }}
                      className="text-xs cursor-pointer hover:bg-gray-100 dark:hover:bg-[#202b36] py-2 flex items-center gap-2"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#2481cc] dark:text-[#2ea6ff]" />
                      <span>{chatWallpaper === "doodle" ? "Clean Background" : "Telegram Matrix Wallpaper"}</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          navigator.clipboard.writeText(window.location.href);
                          toast.success("Topic link copied to clipboard");
                        }
                      }}
                      className="text-xs cursor-pointer hover:bg-gray-100 dark:hover:bg-[#202b36] py-2"
                    >
                      Copy Topic Link
                    </DropdownMenuItem>

                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator className="bg-gray-100 dark:bg-[#242f3d]" />
                        <DropdownMenuItem
                          onClick={() => togglePinTopic(activeTopic)}
                          className="text-xs cursor-pointer hover:bg-gray-100 dark:hover:bg-[#202b36] py-2"
                        >
                          <Pin className="h-3.5 w-3.5 mr-2" />
                          <span>{activeTopic.isPinned ? "Unpin Topic" : "Pin Topic"}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => toggleLockTopic(activeTopic)}
                          className="text-xs cursor-pointer hover:bg-gray-100 dark:hover:bg-[#202b36] py-2"
                        >
                          {activeTopic.isLocked ? (
                            <>
                              <Unlock className="h-3.5 w-3.5 mr-2" />
                              <span>Unlock Topic</span>
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5 mr-2" />
                              <span>Lock Topic</span>
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => togglePrivateTopic(activeTopic)}
                          className="text-xs cursor-pointer hover:bg-gray-100 dark:hover:bg-[#202b36] py-2"
                        >
                          {activeTopic.isPrivate ? (
                            <>
                              <Eye className="h-3.5 w-3.5 mr-2" />
                              <span>Make Public</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5 mr-2" />
                              <span>Make Private</span>
                            </>
                          )}
                        </DropdownMenuItem>
                      </>
                    )}

                    <DropdownMenuSeparator className="bg-gray-100 dark:bg-[#242f3d]" />
                    <DropdownMenuItem
                      onClick={() =>
                        toast.info(
                          "Community rules: Be respectful, ask questions, and follow DIU code of conduct."
                        )
                      }
                      className="text-xs cursor-pointer hover:bg-gray-100 dark:hover:bg-[#202b36] py-2"
                    >
                      Community Guidelines
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* In-Chat Search Bar */}
            {showInChatSearch && (
              <div className="bg-white dark:bg-[#17212b] border-b border-gray-200 dark:border-[#242f3d] px-4 py-2 flex items-center gap-2 z-20">
                <Search className="h-4 w-4 text-gray-400 dark:text-[#708499] shrink-0" />
                <input
                  type="text"
                  value={inChatSearch}
                  onChange={(e) => setInChatSearch(e.target.value)}
                  placeholder="Search in this topic..."
                  className="flex-1 bg-transparent text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-[#708499] outline-none"
                  autoFocus
                />
                {inChatSearch && (
                  <span className="text-[11px] text-gray-500 dark:text-[#708499] mr-1">
                    {displayMessages.length} found
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setInChatSearch("");
                    setShowInChatSearch(false);
                  }}
                  className="p-1 text-gray-400 dark:text-[#708499] hover:text-gray-700 dark:hover:text-white rounded-md"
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

            {/* Messages Container with Telegram Bubbles & Avatars */}
            <div
              className={`flex-1 overflow-y-auto px-3 sm:px-6 py-4 flex flex-col gap-3 custom-scrollbar transition-all ${
                chatWallpaper === "doodle"
                  ? "bg-[radial-gradient(rgba(37,99,235,0.06)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(46,166,255,0.06)_1px,transparent_1px)] [background-size:22px_22px]"
                  : ""
              }`}
              onClick={() => setShowEmojiPicker(false)}
            >
              {/* Centered Date Badge */}
              <div className="flex justify-center my-1.5">
                <span className="px-3 py-1 rounded-full bg-white/80 dark:bg-[#182533]/80 backdrop-blur-md text-[12px] font-medium text-gray-600 dark:text-[#708499] shadow-xs select-none border border-gray-200/80 dark:border-[#243142]/40">
                  {activeTopic.createdAt ? formatTelegramDate(activeTopic.createdAt) : "Welcome"}
                </span>
              </div>

              {/* System Announcement Badge */}
              <div className="flex justify-center my-1">
                <div className="px-3.5 py-1.5 rounded-[16px] bg-white/80 dark:bg-[#182533]/90 text-[12px] text-gray-600 dark:text-[#8699a6] text-center max-w-sm border border-gray-200/80 dark:border-[#243142]/40 shadow-xs font-medium">
                  {activeTopic.isLocked
                    ? `This topic is restricted for broadcasts`
                    : `The topic "${activeTopic.icon} ${activeTopic.title}" is active`}
                </div>
              </div>

              {/* Messages Feed */}
              {messagesLoading ? (
                <div className="flex items-center justify-center py-10 text-gray-400 dark:text-[#708499]">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : displayMessages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400 dark:text-[#708499]">
                  <div className="w-16 h-16 rounded-full bg-white dark:bg-[#182533] border border-gray-200 dark:border-transparent flex items-center justify-center text-3xl mb-3 shadow-inner">
                    {inChatSearch ? "🔍" : activeTopic.icon || "💬"}
                  </div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
                    {inChatSearch
                      ? `No messages matching "${inChatSearch}"`
                      : `No messages in #${activeTopic.title} yet`}
                  </h3>
                  <p className="text-xs max-w-xs leading-relaxed text-gray-500 dark:text-[#708499]">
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
                        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 self-end mb-0.5 shadow-xs border border-gray-200 dark:border-[#243142]/60 bg-gray-100 dark:bg-[#182533]">
                          <img
                            src={avatarUrl}
                            alt={msg.userName}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(msg.userName)}&background=2b5278&color=fff&bold=true`;
                            }}
                          />
                        </div>
                      )}

                      {/* Message Bubble with Desktop Right-Click & Mobile Long-Press */}
                      <div
                        id={`msg-${msg.id}`}
                        onContextMenu={(e) => handleMessageContextMenu(e, msg)}
                        onTouchStart={(e) => handleMessageTouchStart(e, msg)}
                        onTouchMove={handleMessageTouchMove}
                        onTouchEnd={handleMessageTouchEnd}
                        className={`relative max-w-[88%] sm:max-w-[75%] md:max-w-[70%] rounded-2xl p-2.5 sm:p-3 shadow-sm transition-all cursor-pointer active:scale-[0.99] select-none touch-pan-y ${
                          msg.isSystemNotice && msg.noticeType === "moderation"
                            ? "bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-500/50 text-rose-800 dark:text-rose-200"
                            : isMyMessage
                            ? "bg-[#2481cc] dark:bg-[#2b5278] text-white rounded-br-[4px]"
                            : "bg-white dark:bg-[#182533] text-gray-900 dark:text-[#f5f5f5] rounded-bl-[4px] border border-gray-200/80 dark:border-[#243142]/40"
                        }`}
                      >
                        {/* Sender info */}
                        {!isMyMessage && (
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className="font-bold text-[13px] leading-none"
                              style={{ color: nameColor }}
                            >
                              {msg.userName}
                            </span>
                            {msg.isSystemNotice ? (
                              <span className="text-[10px] bg-rose-500/20 text-rose-600 dark:text-rose-300 font-bold px-1.5 py-0.5 rounded-full border border-rose-500/30 flex items-center gap-1">
                                🤖 System
                              </span>
                            ) : msg.isAdmin ? (
                              <span className="text-[10px] bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded-full border border-amber-500/40 flex items-center gap-1">
                                👑 Admin
                              </span>
                            ) : msg.isFaculty ? (
                              <span className="text-[10px] bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded-full border border-amber-500/30 flex items-center gap-1">
                                <GraduationCap className="h-2.5 w-2.5" /> Faculty
                              </span>
                            ) : (
                              <span className="text-[10px] bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-medium px-1.5 py-0.5 rounded-full border border-cyan-200 dark:border-cyan-500/25">
                                DIU Student
                              </span>
                            )}
                          </div>
                        )}

                        {/* Reply Preview inside Bubble */}
                        {msg.replyTo && (
                          <div className={`mb-2 p-1.5 pl-2.5 rounded-lg text-xs ${
                            isMyMessage
                              ? "bg-black/15 border-l-2 border-white/80 text-white/90"
                              : "bg-gray-100 dark:bg-black/25 border-l-2 border-[#2481cc] dark:border-[#2ea6ff] text-gray-800 dark:text-[#c2dbf2]"
                          }`}>
                            <p className={`font-bold text-[11px] leading-none mb-0.5 ${isMyMessage ? "text-white" : "text-[#2481cc] dark:text-[#2ea6ff]"}`}>
                              {msg.replyTo.userName}
                            </p>
                            <p className="text-[11px] truncate leading-tight opacity-90">
                              {msg.replyTo.text}
                            </p>
                          </div>
                        )}

                        {/* Image Attachment (if any) */}
                        {msg.imageUrl && (
                          <div className="mb-2 overflow-hidden rounded-xl bg-black/5 dark:bg-black/20 max-w-sm">
                            <img
                              src={msg.imageUrl}
                              alt="Attachment"
                              draggable={false}
                              className="w-full h-auto object-cover max-h-72 rounded-xl cursor-pointer hover:opacity-95 transition-opacity select-none"
                              onClick={() => window.open(msg.imageUrl, "_blank")}
                            />
                          </div>
                        )}

                        {/* Card Views: Blood Request, Matched Donors, Poll or Text */}
                        {msg.isSystemNotice && msg.noticeType === "moderation" ? (
                          <div className="flex items-start gap-2 text-rose-600 dark:text-rose-300 text-xs py-1">
                            <ShieldAlert className="h-4 w-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                            <p className="leading-relaxed font-medium">{msg.text}</p>
                          </div>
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
                          <div className="flex flex-wrap items-center gap-1 mt-2 mb-0.5">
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
                                  className={`px-2 py-0.5 rounded-full text-xs flex items-center gap-1 border transition-all ${
                                    isMyReaction
                                      ? "bg-blue-50 border-[#2481cc] text-[#2481cc] dark:bg-[#2ea6ff]/25 dark:border-[#2ea6ff] dark:text-white scale-105"
                                      : "bg-gray-100 hover:bg-gray-200 border-gray-200 dark:bg-black/30 dark:border-white/10 dark:hover:border-white/30 text-gray-700 dark:text-white/90"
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
                        <div className="flex items-center justify-end gap-1 mt-1 -mb-1 select-none text-[11px]">
                          <span className={isMyMessage ? "text-blue-100 dark:text-[#9cbcd9]" : "text-gray-400 dark:text-[#708499]"}>
                            {formatTelegramTime(msg.createdAt)}
                          </span>
                          {isMyMessage && <CheckCheck className="h-3.5 w-3.5 text-white dark:text-[#54a3e3]" />}
                        </div>
                      </div>

                      {/* Right Avatar for My Own Messages */}
                      {isMyMessage && (
                        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 self-end mb-0.5 shadow-xs border border-gray-200 dark:border-[#243142]/60 bg-[#2481cc] dark:bg-[#2b5278]">
                          <img
                            src={avatarUrl}
                            alt="Me"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(msg.userName)}&background=2b5278&color=fff&bold=true`;
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Telegram Reply Dock (above input bar) */}
            {replyTarget && (
              <div className="bg-gray-50 dark:bg-[#1c2834] border-t border-gray-200 dark:border-[#101921] px-4 py-2 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-1 h-8 rounded-full bg-[#2481cc] dark:bg-[#2ea6ff]" />
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold text-[#2481cc] dark:text-[#2ea6ff] leading-none mb-0.5">
                      Replying to {replyTarget.userName}
                    </p>
                    <p className="text-[12px] text-gray-600 dark:text-[#8699a6] truncate leading-tight">
                      {replyTarget.text}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="p-1 text-gray-400 hover:text-gray-700 dark:text-[#708499] dark:hover:text-white rounded-full hover:bg-gray-200 dark:hover:bg-[#2b3a4a] transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Bottom Input Dock */}
            <div className="shrink-0 bg-white dark:bg-[#17212b] border-t border-gray-200 dark:border-[#101921] px-3 sm:px-4 py-2.5 relative">
              {/* Case 1: User is restricted by Admin */}
              {restriction && !isAdmin ? (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-800 dark:text-rose-200">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="h-5 w-5 text-rose-500 dark:text-rose-400 shrink-0" />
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
                <div className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gray-100 dark:bg-[#202b36] text-gray-500 dark:text-[#708499] text-xs font-medium border border-gray-200 dark:border-[#2b3a4a]/50">
                  <Lock className="h-4 w-4 text-gray-400 dark:text-[#708499]" />
                  <span>Only administrators and moderators can post in this topic.</span>
                </div>
              ) : !user ? (
                /* Case 3: User is not logged in */
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#202b36] border border-gray-200 dark:border-[#2b3a4a]/50">
                  <div className="flex items-center gap-2.5 text-left">
                    <div className="w-8 h-8 rounded-full bg-blue-500/15 flex items-center justify-center text-[#2481cc] dark:text-[#2ea6ff] shrink-0">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-900 dark:text-white leading-tight">
                        {selectedTopicId === "blood-donate" ? "জরুরি রক্ত রিকোয়েস্ট পাঠাতে সাইন ইন করুন" : "Join the Discussion"}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-[#708499] leading-tight">
                        {selectedTopicId === "blood-donate"
                          ? "রক্তের আবেদন পোস্ট করতে এবং ক্যাম্পাস ডোনারদের এলার্ট পাঠাতে DIU গুগল একাউন্ট প্রয়োজন।"
                          : "Sign in with your university Google account (@diu.edu.bd) to send messages."}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={loginWithGoogle}
                    className="w-full sm:w-auto px-4 py-2 bg-[#2481cc] hover:bg-[#1e6fb3] dark:bg-[#2ea6ff] dark:hover:bg-[#2595e8] text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign in with DIU Email</span>
                  </button>
                </div>
              ) : !isAuthorized && !isAdmin ? (
                /* Case 4: User is logged in with an unapproved email */
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                  <div className="flex items-center gap-2.5 text-left">
                    <AlertCircle className="h-5 w-5 text-amber-500 dark:text-amber-400 shrink-0" />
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
                    className="w-full sm:w-auto px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold rounded-lg transition-colors shrink-0"
                  >
                    Switch Account
                  </button>
                </div>
              ) : (
                /* Case 5: Authorized User or Admin */
                <div className="flex flex-col gap-2">
                  {/* Admin Broadcast Notice in locked topics */}
                  {activeTopic.isLocked && isAdmin && (
                    <div className="flex items-center justify-center gap-2 py-1 px-3 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold border border-amber-500/30">
                      <span>👑 Administrator Broadcast Mode: You have posting privileges in this locked topic.</span>
                    </div>
                  )}

                  {/* SPECIAL DOCK FOR /community/blood-donate:
                      Removes write message text box and poll button;
                      Renders ONLY a prominent, eye-catching Emergency Blood Request button! */}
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
                      <p className="text-[11px] sm:text-xs text-gray-500 dark:text-[#8699a6] mt-2 text-center flex items-center justify-center gap-1.5 font-medium">
                        <HeartPulse className="h-3.5 w-3.5 text-red-500 shrink-0 animate-pulse" />
                        <span>আবেদন করলে তাৎক্ষণিকভাবে সকল সাবস্ক্রাইবারদের কাছে Firebase পুশ নোটিফিকেশন পৌঁছে যাবে এবং চ্যাটে পোস্ট হবে</span>
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Image attachment preview chip if selected */}
                      {imagePreview && (
                        <div className="flex items-center gap-2 p-2 bg-gray-100 dark:bg-[#202b36] rounded-xl border border-gray-200 dark:border-[#2b3a4a] max-w-xs">
                          <img src={imagePreview} alt="Preview" className="w-12 h-12 object-cover rounded-lg" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold text-gray-900 dark:text-white truncate">{selectedFile?.name}</p>
                            <p className="text-[10px] text-gray-500 dark:text-[#708499]">Ready to send</p>
                          </div>
                          <button
                            onClick={handleClearImage}
                            className="p-1 hover:bg-gray-200 dark:hover:bg-[#2c3b4c] text-gray-500 dark:text-[#708499] hover:text-gray-900 dark:hover:text-white rounded-full"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}

                      {/* Telegram Full Emoji Picker Popover */}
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

                      {/* Real-time Content Safety Warning Badge */}
                      {inputSafetyWarning && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-medium animate-in fade-in slide-in-from-bottom-1 duration-200 shadow-sm">
                          <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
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
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-[#708499] dark:hover:text-[#f5f5f5] rounded-full dark:hover:bg-[#202b36] transition-colors shrink-0"
                          title="Attach image"
                          disabled={isUploading || isSending}
                        >
                          <Paperclip className="h-5 w-5" />
                        </button>

                        {/* Emoji Toggle */}
                        <button
                          type="button"
                          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                          className={`p-2 rounded-full transition-colors shrink-0 ${
                            showEmojiPicker
                              ? "text-[#2481cc] bg-blue-50 dark:text-[#2ea6ff] dark:bg-[#202b36]"
                              : "text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-[#708499] dark:hover:text-[#f5f5f5] dark:hover:bg-[#202b36]"
                          }`}
                          title="Insert emoji"
                        >
                          <Smile className="h-5 w-5" />
                        </button>

                        {/* Telegram Poll Button */}
                        <button
                          type="button"
                          onClick={() => setIsPollModalOpen(true)}
                          className="p-2 text-gray-500 hover:text-[#2481cc] hover:bg-gray-100 dark:text-[#708499] dark:hover:text-[#2ea6ff] rounded-full dark:hover:bg-[#202b36] transition-colors shrink-0"
                          title="Create Community Poll"
                          disabled={isUploading || isSending}
                        >
                          <BarChart3 className="h-5 w-5" />
                        </button>

                        {/* Text Input */}
                        <div className="flex-1 min-w-0 bg-gray-100 dark:bg-[#242f3d] rounded-[22px] px-4 py-2 flex items-center focus-within:ring-1 focus-within:ring-[#2481cc] transition-all">
                          <input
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
                            className="w-full bg-transparent text-[14px] text-gray-900 dark:text-[#f5f5f5] placeholder-gray-400 dark:placeholder-[#708499] outline-none"
                          />
                        </div>

                        {/* Send Button */}
                        <button
                          type="button"
                          onClick={handleSend}
                          disabled={isSending || isUploading || (!inputText.trim() && !selectedFile)}
                          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-md shrink-0 ${
                            inputText.trim() || selectedFile
                              ? "bg-[#2481cc] hover:bg-[#1e6fb3] dark:bg-[#2ea6ff] dark:hover:bg-[#2595e8] active:scale-95 text-white cursor-pointer"
                              : "bg-gray-200 dark:bg-[#242f3d] text-gray-400 dark:text-[#708499] cursor-not-allowed"
                          }`}
                          title="Send message"
                        >
                          {isSending || isUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4 ml-0.5" />
                          )}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Desktop placeholder when no topic is selected (at /community on desktop) */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-500 dark:text-[#708499]">
            <div className="w-16 h-16 rounded-full bg-white dark:bg-[#182533] border border-gray-200 dark:border-transparent flex items-center justify-center mb-4 text-[#2481cc] dark:text-[#2ea6ff] shadow-inner">
              <MessageSquare className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Select a Topic to Start Chatting</h2>
            <p className="text-sm max-w-sm text-gray-500 dark:text-[#708499] leading-relaxed">
              Choose an announcement, general chat, or specific topic from the left sidebar to view messages and join discussions.
            </p>
            <button
              onClick={() => handleSelectTopic(topics[0] || ({ id: "main-chat" } as any))}
              className="mt-4 px-4 py-2 bg-[#2481cc] hover:bg-[#1e6fb3] dark:bg-[#2b5278] dark:hover:bg-[#346290] text-white text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <span>Open Main Chat</span>
            </button>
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
            className="fixed z-50 w-56 bg-white/95 dark:bg-[#17212b]/95 backdrop-blur-xl border border-gray-200 dark:border-[#242f3d] text-gray-900 dark:text-[#f5f5f5] rounded-xl shadow-2xl p-1.5 flex flex-col divide-y divide-gray-100 dark:divide-[#242f3d]/60 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Quick Emoji Reactions */}
            <div className="px-1.5 py-1 flex items-center justify-between gap-1 bg-gray-100 dark:bg-[#101921]/60 rounded-lg mb-1">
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
                  className="p-1 hover:scale-125 transition-transform text-sm select-none rounded hover:bg-gray-200 dark:hover:bg-white/10"
                  title={`React ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Header with Sender info */}
            <div className="px-2.5 py-1.5 text-xs text-gray-500 dark:text-[#708499]">
              <p className="font-bold text-gray-900 dark:text-white truncate">{messageContextMenu.message.userName}</p>
              <p className="text-[10px] truncate opacity-80">{messageContextMenu.message.userEmail}</p>
            </div>

            <div className="py-1 flex flex-col gap-0.5">
              {/* Reply */}
              <button
                type="button"
                onClick={() => handleReplyToMessage(messageContextMenu.message!)}
                className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg transition-colors text-left"
              >
                <Reply className="h-4 w-4 text-[#2481cc] dark:text-[#2ea6ff]" />
                <span>Reply</span>
              </button>

              {/* Copy Text */}
              {messageContextMenu.message.text && (
                <button
                  type="button"
                  onClick={() => handleCopyMessageText(messageContextMenu.message!.text)}
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg transition-colors text-left"
                >
                  <Copy className="h-4 w-4 text-gray-400 dark:text-[#708499]" />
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
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg transition-colors text-left"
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
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-[#202b36] hover:text-rose-700 dark:hover:text-rose-300 rounded-lg transition-colors text-left font-medium"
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
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-[#202b36] hover:text-amber-700 dark:hover:text-amber-300 rounded-lg transition-colors text-left font-semibold"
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
            className="fixed z-50 w-56 bg-white/95 dark:bg-[#17212b]/95 backdrop-blur-xl border border-gray-200 dark:border-[#242f3d] text-gray-900 dark:text-[#f5f5f5] rounded-xl shadow-2xl p-1.5 flex flex-col divide-y divide-gray-100 dark:divide-[#242f3d]/60 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Topic Title Header */}
            <div className="px-2.5 py-1.5 text-xs text-gray-500 dark:text-[#708499]">
              <p className="font-bold text-gray-900 dark:text-white truncate flex items-center gap-2">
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
                className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg transition-colors text-left font-medium"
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
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg transition-colors text-left"
                >
                  <Pin className={`h-4 w-4 ${topicContextMenu.topic.isPinned ? "fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400" : "text-gray-400 dark:text-[#708499]"}`} />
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
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg transition-colors text-left"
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
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg transition-colors text-left"
                >
                  {topicContextMenu.topic.isPrivate ? (
                    <>
                      <Eye className="h-4 w-4 text-[#2481cc] dark:text-[#2ea6ff]" />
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
                  className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-[#202b36] hover:text-rose-700 dark:hover:text-rose-300 rounded-lg transition-colors text-left font-semibold"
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
      <AnimatePresence>
        {newTopicModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-white dark:bg-[#17212b] border border-gray-200 dark:border-[#242f3d] rounded-2xl shadow-2xl p-5 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#2481cc]/15 dark:bg-[#2ea6ff]/15 flex items-center justify-center text-[#2481cc] dark:text-[#2ea6ff]">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white leading-tight">Create New Topic</h3>
                    <p className="text-xs text-gray-500 dark:text-[#708499] leading-tight">
                      Add a discussion category to the DIU Community
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowTopicEmojiPicker(false);
                    setNewTopicModal((prev) => ({ ...prev, isOpen: false }));
                  }}
                  className="p-1 text-gray-400 hover:text-gray-700 dark:text-[#708499] dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-[#202b36]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Title & Icon Inputs */}
              <div className="space-y-3 mb-4">
                <div>
                  <label className="text-xs text-gray-600 dark:text-[#708499] uppercase font-bold block mb-1.5">
                    Topic Title *
                  </label>
                  <input
                    type="text"
                    value={newTopicModal.title}
                    onChange={(e) =>
                      setNewTopicModal((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. Blood Donation, Midterm Resources, Career"
                    className="w-full bg-gray-50 dark:bg-[#242f3d] border border-gray-200 dark:border-transparent text-sm text-gray-900 dark:text-white px-3.5 py-2 rounded-xl outline-none focus:ring-2 focus:ring-[#2481cc] dark:focus:ring-[#2ea6ff]"
                  />
                </div>

                <div>
                  <label className="text-xs text-gray-600 dark:text-[#708499] uppercase font-bold block mb-1.5">
                    Topic SVG Icon
                  </label>

                  {/* Selected Icon Highlight Preview */}
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#202b36] border border-gray-200 dark:border-[#2b3a4a] mb-2.5">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${getTopicIconDef(newTopicModal.icon).bgClass}`}>
                      <TopicSvgIcon icon={newTopicModal.icon} size="lg" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{getTopicIconDef(newTopicModal.icon).name}</p>
                      <p className="text-[11px] text-gray-500 dark:text-[#708499]">Vector SVG Channel Icon</p>
                    </div>
                  </div>

                  {/* SVG Icon Selector Grid */}
                  <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                    {TOPIC_SVG_ICONS.map((item) => {
                      const IconComp = item.icon;
                      const isSelected = newTopicModal.icon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setNewTopicModal((prev) => ({ ...prev, icon: item.id }))}
                          className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 border transition-all text-center ${
                            isSelected
                              ? "bg-[#2481cc]/15 dark:bg-[#2ea6ff]/20 border-[#2481cc] dark:border-[#2ea6ff] scale-105 shadow-sm"
                              : "bg-gray-50 dark:bg-[#202b36] border-gray-200 dark:border-[#2b3a4a]/60 hover:bg-gray-100 dark:hover:bg-[#283644] hover:border-[#2481cc]/40 dark:hover:border-[#2ea6ff]/40"
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.bgClass}`}>
                            <IconComp className={`w-4 h-4 ${item.colorClass}`} />
                          </div>
                          <span className="text-[10px] font-semibold text-gray-800 dark:text-white/90 truncate w-full">
                            {item.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-600 dark:text-[#708499] uppercase font-bold block mb-1.5">
                    Description
                  </label>
                  <input
                    type="text"
                    value={newTopicModal.description}
                    onChange={(e) =>
                      setNewTopicModal((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Brief info about this topic"
                    className="w-full bg-gray-50 dark:bg-[#242f3d] border border-gray-200 dark:border-transparent text-sm text-gray-900 dark:text-white px-3.5 py-2 rounded-xl outline-none focus:ring-2 focus:ring-[#2481cc] dark:focus:ring-[#2ea6ff]"
                  />
                </div>
              </div>

              {/* Toggles (Pinned, Locked, Private) */}
              <div className="space-y-2 mb-5 p-3 rounded-xl bg-gray-50 dark:bg-[#202b36] border border-gray-200 dark:border-[#2b3a4a]/50 text-xs text-gray-700 dark:text-gray-200">
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Pin className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                    <span>Pin to top of topic list</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={newTopicModal.isPinned}
                    onChange={(e) =>
                      setNewTopicModal((prev) => ({ ...prev, isPinned: e.target.checked }))
                    }
                    className="rounded accent-[#2481cc] dark:accent-[#2ea6ff] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-rose-500 dark:text-rose-400" />
                    <span>Lock topic (Only admins can post)</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={newTopicModal.isLocked}
                    onChange={(e) =>
                      setNewTopicModal((prev) => ({ ...prev, isLocked: e.target.checked }))
                    }
                    className="rounded accent-[#2481cc] dark:accent-[#2ea6ff] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-2">
                    <EyeOff className="h-4 w-4 text-purple-500 dark:text-purple-400" />
                    <span>Private topic (Only admins can view)</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={newTopicModal.isPrivate}
                    onChange={(e) =>
                      setNewTopicModal((prev) => ({ ...prev, isPrivate: e.target.checked }))
                    }
                    className="rounded accent-[#2481cc] dark:accent-[#2ea6ff] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowTopicEmojiPicker(false);
                    setNewTopicModal((prev) => ({ ...prev, isOpen: false }));
                  }}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-[#708499] hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateNewTopic}
                  className="px-4 py-2 text-xs font-bold text-white rounded-xl bg-[#2481cc] hover:bg-[#1e6fb3] dark:bg-[#2ea6ff] dark:hover:bg-[#2595e8] transition-all shadow-md flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Topic</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          TELEGRAM RESTRICTION MODAL (Admin Time-Wise Mute/Ban)
         ========================================================================= */}
      <AnimatePresence>
        {restrictModal.isOpen && restrictModal.targetUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-[#17212b] border border-gray-200 dark:border-[#242f3d] rounded-2xl shadow-2xl p-5 text-gray-900 dark:text-white"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-500 dark:text-amber-400">
                    <UserX className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white leading-tight">Restrict User</h3>
                    <p className="text-xs text-gray-500 dark:text-[#708499] leading-tight">
                      {restrictModal.targetUser.userName} ({restrictModal.targetUser.userEmail})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRestrictModal((prev) => ({ ...prev, isOpen: false }))}
                  className="p-1 text-gray-400 hover:text-gray-700 dark:text-[#708499] dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-[#202b36]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Time Duration Selection */}
              <div className="mb-4">
                <label className="text-xs text-gray-600 dark:text-[#708499] uppercase font-bold block mb-2">
                  Restriction Duration
                </label>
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
                      className={`p-2 rounded-xl text-xs font-semibold border transition-all text-left ${
                        restrictModal.durationMinutes === option.value
                          ? "bg-[#2481cc] dark:bg-[#2ea6ff] text-white border-[#2481cc] dark:border-[#2ea6ff]"
                          : option.value === 0
                          ? "bg-gray-50 dark:bg-[#202b36] text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-[#283644]"
                          : "bg-gray-50 dark:bg-[#202b36] text-gray-600 dark:text-[#708499] border-gray-200 dark:border-[#2b3a4a] hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#283644]"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reason */}
              <div className="mb-5">
                <label className="text-xs text-gray-600 dark:text-[#708499] uppercase font-bold block mb-1.5">
                  Reason (Optional)
                </label>
                <input
                  type="text"
                  value={restrictModal.reason}
                  onChange={(e) =>
                    setRestrictModal((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  placeholder="e.g. Spam, offensive language, or rule violation"
                  className="w-full bg-gray-50 dark:bg-[#242f3d] border border-gray-200 dark:border-transparent text-sm text-gray-900 dark:text-white px-3.5 py-2 rounded-xl outline-none focus:ring-2 focus:ring-[#2481cc] dark:focus:ring-[#2ea6ff]"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestrictModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-[#708499] hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyRestriction}
                  className={`px-4 py-2 text-xs font-bold text-white rounded-xl transition-all shadow-md ${
                    restrictModal.durationMinutes === 0
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-[#2481cc] hover:bg-[#1e6fb3] dark:bg-[#2ea6ff] dark:hover:bg-[#2595e8]"
                  }`}
                >
                  {restrictModal.durationMinutes === 0 ? "Lift Restriction" : "Apply Restriction"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
    </div>
  );
}
