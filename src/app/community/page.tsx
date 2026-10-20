"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  MoreVertical,
  Lock,
  Check,
  CheckCheck,
  Pin,
  Paperclip,
  Send,
  Mic,
  Smile,
  Trash2,
  Image as ImageIcon,
  X,
  ShieldCheck,
  GraduationCap,
  LogOut,
  LogIn,
  User as UserIcon,
  Sparkles,
  Loader2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { useCommunity } from "@/hooks/use-community";
import { CommunityTopic, CommunityMessage } from "@/lib/community-types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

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

export default function CommunityPage() {
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>("main-chat");
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  const [inputText, setInputText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    user,
    authLoading,
    isAuthorized,
    topics,
    topicsLoading,
    messages,
    messagesLoading,
    memberCount,
    loginWithGoogle,
    logout,
    sendMessage,
    deleteMessage,
  } = useCommunity(selectedTopicId);

  // Active topic object
  const activeTopic = useMemo(() => {
    return topics.find((t) => t.id === selectedTopicId) || topics[0];
  }, [topics, selectedTopicId]);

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

  const handleSelectTopic = (topic: CommunityTopic) => {
    setSelectedTopicId(topic.id);
    setIsMobileChatOpen(true);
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

      const success = await sendMessage(selectedTopicId, inputText, uploadedUrl);
      if (success) {
        setInputText("");
        handleClearImage();
        setShowEmojiPicker(false);
      }
    } catch (err: any) {
      console.error("Sending error:", err);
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

  // Quick Emoji Click
  const insertEmoji = (emoji: string) => {
    setInputText((prev) => prev + emoji);
  };

  return (
    <div className="flex h-screen h-[100dvh] w-full overflow-hidden bg-[#0e1621] text-[#f5f5f5] font-sans select-none">
      {/* =========================================================================
          LEFT COLUMN: TELEGRAM TOPICS SIDEBAR (Screenshot 1)
          Visible on Desktop; On Mobile, shown when !isMobileChatOpen
         ========================================================================= */}
      <aside
        className={`w-full md:w-[320px] lg:w-[360px] shrink-0 border-r border-[#101921] bg-[#17212b] flex flex-col h-full z-20 transition-transform duration-200 ${
          isMobileChatOpen ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Sidebar Header (Screenshot 1 top bar) */}
        <div className="h-[58px] px-3.5 flex items-center justify-between border-b border-[#101921] shrink-0 bg-[#17212b]">
          <div className="flex items-center gap-3">
            <Link
              href="/menu"
              className="p-1.5 -ml-1 text-[#708499] hover:text-[#f5f5f5] rounded-full hover:bg-[#202b36] transition-colors"
              title="Back to DIU Sync"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-[17px] font-bold leading-tight text-[#f5f5f5]">DIU Sync</h1>
              <p className="text-[13px] text-[#708499] leading-tight flex items-center gap-1.5">
                <span>{memberCount} members</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="p-2 text-[#708499] hover:text-[#f5f5f5] rounded-full hover:bg-[#202b36] transition-colors"
                  aria-label="Options"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 bg-[#17212b] border-[#242f3d] text-[#f5f5f5] shadow-2xl rounded-xl p-1"
              >
                <div className="px-3 py-2 text-xs text-[#708499]">
                  {user ? (
                    <div>
                      <p className="font-semibold text-white truncate">{user.displayName || "User"}</p>
                      <p className="truncate text-[11px] opacity-80">{user.email}</p>
                      {isAuthorized ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-bold mt-1">
                          <ShieldCheck className="h-3 w-3" /> DIU Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-400 font-bold mt-1">
                          <AlertCircle className="h-3 w-3" /> Not a DIU Email
                        </span>
                      )}
                    </div>
                  ) : (
                    <p>Not signed in</p>
                  )}
                </div>
                <DropdownMenuSeparator className="bg-[#242f3d]" />
                {user ? (
                  <DropdownMenuItem
                    onClick={logout}
                    className="flex items-center gap-2 cursor-pointer text-rose-400 hover:bg-[#202b36] hover:text-rose-300 rounded-lg text-xs font-semibold py-2"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onClick={loginWithGoogle}
                    className="flex items-center gap-2 cursor-pointer text-primary hover:bg-[#202b36] rounded-lg text-xs font-semibold py-2"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Sign In with DIU Email</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="bg-[#242f3d]" />
                <DropdownMenuItem asChild>
                  <Link
                    href="/"
                    className="flex items-center gap-2 cursor-pointer text-[#708499] hover:text-white hover:bg-[#202b36] rounded-lg text-xs py-2"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Go to DIU Routine</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Topics Search Bar (Subtle Telegram input) */}
        <div className="px-3 py-2 shrink-0 border-b border-[#101921]/60">
          <div className="relative flex items-center bg-[#242f3d] rounded-[22px] px-3.5 py-1.5 focus-within:ring-1 focus-within:ring-[#2481cc] transition-all">
            <Search className="h-4 w-4 text-[#708499] mr-2 shrink-0" />
            <input
              type="text"
              placeholder="Search topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-sm text-[#f5f5f5] placeholder-[#708499] outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-[#708499] hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Verification Alert Banner if Not Logged in or Non-DIU */}
        {!authLoading && (!user || !isAuthorized) && (
          <div className="mx-2.5 my-2 p-2.5 rounded-xl bg-[#202b36] border border-[#2b3a4a] text-xs shrink-0 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#2ea6ff] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-[#f5f5f5] leading-tight">
                DIU Email Required to Post
              </p>
              <p className="text-[10px] text-[#708499] leading-tight mt-0.5">
                Only <span className="text-[#2ea6ff] font-bold">@diu.edu.bd</span> &{" "}
                <span className="text-[#2ea6ff] font-bold">@daffodilvarsity.edu.bd</span> accounts can send messages.
              </p>
              <button
                onClick={loginWithGoogle}
                className="mt-2 w-full py-1.5 px-2 bg-[#2b5278] hover:bg-[#346290] text-white text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in with Google</span>
              </button>
            </div>
          </div>
        )}

        {/* Topics List (Matches items from Screenshot 1) */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#101921]/20 custom-scrollbar">
          {topicsLoading ? (
            <div className="flex flex-col items-center justify-center h-40 text-[#708499]">
              <Loader2 className="h-6 w-6 animate-spin mb-2" />
              <p className="text-xs">Loading topics...</p>
            </div>
          ) : filteredTopics.length === 0 ? (
            <div className="text-center py-10 text-[#708499] text-xs">No topics found</div>
          ) : (
            filteredTopics.map((topic) => {
              const isSelected = selectedTopicId === topic.id;
              return (
                <div
                  key={topic.id}
                  onClick={() => handleSelectTopic(topic)}
                  className={`px-3 py-2.5 flex items-center gap-3 cursor-pointer select-none transition-colors duration-150 ${
                    isSelected ? "bg-[#2b5278]" : "hover:bg-[#202b36]"
                  }`}
                >
                  {/* Topic Icon Container */}
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg bg-[#242f3d] shrink-0 shadow-inner">
                    <span>{topic.icon}</span>
                  </div>

                  {/* Topic Content & Last Message Preview */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h2
                        className={`text-[15px] font-semibold truncate leading-tight ${
                          isSelected ? "text-white" : "text-[#f5f5f5]"
                        }`}
                      >
                        {topic.title}
                      </h2>
                      <div className="flex items-center gap-1 shrink-0 text-[#708499] text-[11px]">
                        {topic.isLocked ? (
                          <Lock className="h-3 w-3 text-[#708499]" />
                        ) : (
                          <Check className="h-3.5 w-3.5 text-[#54a3e3]" />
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
                          isSelected ? "text-[#c2dbf2]" : "text-[#708499]"
                        }`}
                      >
                        {topic.lastMessage || topic.description || "The topic was created"}
                      </p>
                      {topic.isPinned && (
                        <Pin className="h-3.5 w-3.5 text-[#708499] shrink-0 fill-[#708499]" />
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
          Visible on Desktop; On Mobile, shown when isMobileChatOpen
         ========================================================================= */}
      <main
        className={`flex-1 flex flex-col h-full bg-[#0e1621] relative overflow-hidden ${
          !isMobileChatOpen ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Chat Header (Screenshot 2 top bar) */}
        <div className="h-[58px] px-4 flex items-center justify-between border-b border-[#101921] bg-[#17212b] shrink-0 z-10">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Back Button to return to topic list */}
            <button
              onClick={() => setIsMobileChatOpen(false)}
              className="md:hidden p-1.5 -ml-1 text-[#708499] hover:text-[#f5f5f5] rounded-full hover:bg-[#202b36] transition-colors"
              aria-label="Back to topics"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="w-9 h-9 rounded-full bg-[#242f3d] flex items-center justify-center text-lg shrink-0">
              {activeTopic?.icon || "💬"}
            </div>

            <div className="min-w-0">
              <h2 className="text-[16px] font-bold text-[#f5f5f5] leading-tight truncate flex items-center gap-1.5">
                <span>{activeTopic?.title || "Community Chat"}</span>
                {activeTopic?.isLocked && <Lock className="h-3.5 w-3.5 text-[#708499]" />}
              </h2>
              <p className="text-[12px] text-[#708499] leading-tight truncate">
                {messages.length} {messages.length === 1 ? "message" : "messages"} • DIU Verified Group
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => toast.info(`Viewing ${activeTopic?.title}: ${activeTopic?.description}`)}
              className="p-2 text-[#708499] hover:text-[#f5f5f5] rounded-full hover:bg-[#202b36] transition-colors"
              title="Topic info"
            >
              <Search className="h-4 w-4" />
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="p-2 text-[#708499] hover:text-[#f5f5f5] rounded-full hover:bg-[#202b36] transition-colors"
                  aria-label="Topic options"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-48 bg-[#17212b] border-[#242f3d] text-[#f5f5f5] shadow-2xl rounded-xl p-1"
              >
                <DropdownMenuItem
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    toast.success("Community link copied to clipboard");
                  }}
                  className="text-xs cursor-pointer hover:bg-[#202b36] py-2"
                >
                  Copy Topic Link
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    toast.info(
                      "Community rules: Be respectful, ask questions, and follow DIU code of conduct."
                    )
                  }
                  className="text-xs cursor-pointer hover:bg-[#202b36] py-2"
                >
                  Community Guidelines
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* =========================================================================
            MESSAGES CONTAINER (Telegram background #0e1621 with bubbles)
           ========================================================================= */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 flex flex-col gap-3 custom-scrollbar">
          {/* Centered Date Badge (Screenshot 2: "October 2") */}
          <div className="flex justify-center my-2">
            <span className="px-3 py-1 rounded-full bg-[#182533]/80 backdrop-blur-md text-[12px] font-medium text-[#708499] shadow-sm select-none border border-[#243142]/40">
              {activeTopic?.createdAt
                ? formatTelegramDate(activeTopic.createdAt)
                : "Welcome"}
            </span>
          </div>

          {/* System Announcement / Topic Created Badge (Screenshot 2 bottom center) */}
          <div className="flex justify-center my-1.5">
            <div className="px-3.5 py-1.5 rounded-[16px] bg-[#182533]/90 text-[12px] text-[#8699a6] text-center max-w-sm border border-[#243142]/40 shadow-xs">
              {activeTopic?.isLocked
                ? `${activeTopic.lastMessage || "Topic is locked by admin"}`
                : `The topic "${activeTopic?.icon} ${activeTopic?.title}" was created`}
            </div>
          </div>

          {/* Messages Feed */}
          {messagesLoading ? (
            <div className="flex items-center justify-center py-10 text-[#708499]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-[#708499]">
              <div className="w-16 h-16 rounded-full bg-[#182533] flex items-center justify-center text-3xl mb-3 shadow-inner">
                {activeTopic?.icon || "💬"}
              </div>
              <h3 className="text-base font-bold text-white mb-1">
                No messages in #{activeTopic?.title} yet
              </h3>
              <p className="text-xs max-w-xs leading-relaxed">
                {activeTopic?.isLocked
                  ? "This topic is broadcast-only for updates."
                  : "Be the first to say hello or ask a question!"}
              </p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isMyMessage = user && user.uid === msg.userId;
              const nameColor = getNameColor(msg.userName || "User");

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col group ${isMyMessage ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`relative max-w-[85%] sm:max-w-[70%] md:max-w-[65%] rounded-2xl p-2.5 sm:p-3 shadow-md transition-all ${
                      isMyMessage
                        ? "bg-[#2b5278] text-[#f5f5f5] rounded-br-[4px]"
                        : "bg-[#182533] text-[#f5f5f5] rounded-bl-[4px] border border-[#243142]/40"
                    }`}
                  >
                    {/* Incoming sender info */}
                    {!isMyMessage && (
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="font-bold text-[13px] leading-none"
                          style={{ color: nameColor }}
                        >
                          {msg.userName}
                        </span>
                        {msg.isFaculty ? (
                          <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-1.5 py-0.5 rounded-full border border-amber-500/30 flex items-center gap-1">
                            <GraduationCap className="h-2.5 w-2.5" /> Faculty
                          </span>
                        ) : (
                          <span className="text-[10px] bg-cyan-500/15 text-cyan-300 font-medium px-1.5 py-0.5 rounded-full border border-cyan-500/25">
                            DIU Student
                          </span>
                        )}
                      </div>
                    )}

                    {/* Image Attachment (if any) */}
                    {msg.imageUrl && (
                      <div className="mb-2 overflow-hidden rounded-xl bg-black/20 max-w-sm">
                        <img
                          src={msg.imageUrl}
                          alt="Attachment"
                          className="w-full h-auto object-cover max-h-72 rounded-xl cursor-pointer hover:opacity-95 transition-opacity"
                          onClick={() => window.open(msg.imageUrl, "_blank")}
                        />
                      </div>
                    )}

                    {/* Text Content */}
                    <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words selection:bg-white/20">
                      {msg.text}
                    </p>

                    {/* Message Meta: Time & Checkmark */}
                    <div className="flex items-center justify-end gap-1 mt-1 -mb-1 select-none text-[11px] text-[#708499]">
                      <span className={isMyMessage ? "text-[#9cbcd9]" : "text-[#708499]"}>
                        {formatTelegramTime(msg.createdAt)}
                      </span>
                      {isMyMessage && <CheckCheck className="h-3.5 w-3.5 text-[#54a3e3]" />}

                      {/* Delete own message */}
                      {isMyMessage && (
                        <button
                          onClick={() => deleteMessage(selectedTopicId!, msg.id, msg.userId)}
                          className="opacity-0 group-hover:opacity-100 ml-1 text-rose-400 hover:text-rose-300 transition-opacity p-0.5 rounded"
                          title="Delete message"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* =========================================================================
            BOTTOM CHAT INPUT DOCK (Matches Screenshot 2 Bottom)
           ========================================================================= */}
        <div className="shrink-0 bg-[#17212b] border-t border-[#101921] px-3 sm:px-4 py-2.5">
          {/* Case 1: Topic is locked */}
          {activeTopic?.isLocked ? (
            <div className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#202b36] text-[#708499] text-xs font-medium border border-[#2b3a4a]/50">
              <Lock className="h-4 w-4 text-[#708499]" />
              <span>Only administrators and moderators can post in this topic.</span>
            </div>
          ) : !user ? (
            /* Case 2: User is not logged in */
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-[#202b36] border border-[#2b3a4a]/50">
              <div className="flex items-center gap-2.5 text-left">
                <div className="w-8 h-8 rounded-full bg-[#2ea6ff]/15 flex items-center justify-center text-[#2ea6ff] shrink-0">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white leading-tight">
                    Join the Discussion
                  </p>
                  <p className="text-[11px] text-[#708499] leading-tight">
                    Sign in with your university Google account (@diu.edu.bd) to send messages.
                  </p>
                </div>
              </div>
              <button
                onClick={loginWithGoogle}
                className="w-full sm:w-auto px-4 py-2 bg-[#2ea6ff] hover:bg-[#2595e8] text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm shrink-0"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in with DIU Email</span>
              </button>
            </div>
          ) : !isAuthorized ? (
            /* Case 3: User is logged in with an unapproved email */
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <div className="flex items-center gap-2.5 text-left">
                <AlertCircle className="h-5 w-5 text-amber-400 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-amber-200 leading-tight">
                    Posting Restricted
                  </p>
                  <p className="text-[11px] text-amber-300/80 leading-tight mt-0.5">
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
            /* Case 4: Authorized DIU User - Full Telegram Input Bar */
            <div className="flex flex-col gap-2">
              {/* Image attachment preview chip if selected */}
              {imagePreview && (
                <div className="flex items-center gap-2 p-2 bg-[#202b36] rounded-xl border border-[#2b3a4a] max-w-xs">
                  <img src={imagePreview} alt="Preview" className="w-12 h-12 object-cover rounded-lg" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">{selectedFile?.name}</p>
                    <p className="text-[10px] text-[#708499]">Ready to send</p>
                  </div>
                  <button
                    onClick={handleClearImage}
                    className="p-1 hover:bg-[#2c3b4c] text-[#708499] hover:text-white rounded-full"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Emoji bar popout */}
              <AnimatePresence>
                {showEmojiPicker && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="flex items-center gap-2 p-2 bg-[#202b36] rounded-xl border border-[#2b3a4a] overflow-x-auto custom-scrollbar"
                  >
                    {["👍", "❤️", "🔥", "🎉", "🎓", "📚", "💻", "✨", "🙏", "😂", "🚀", "💡"].map(
                      (emoji) => (
                        <button
                          key={emoji}
                          onClick={() => insertEmoji(emoji)}
                          className="text-lg hover:scale-125 transition-transform p-1"
                        >
                          {emoji}
                        </button>
                      )
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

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
                  className="p-2 text-[#708499] hover:text-[#f5f5f5] rounded-full hover:bg-[#202b36] transition-colors shrink-0"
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
                      ? "text-[#2ea6ff] bg-[#202b36]"
                      : "text-[#708499] hover:text-[#f5f5f5] hover:bg-[#202b36]"
                  }`}
                  title="Insert emoji"
                >
                  <Smile className="h-5 w-5" />
                </button>

                {/* Text Input */}
                <div className="flex-1 min-w-0 bg-[#242f3d] rounded-[22px] px-4 py-2 flex items-center focus-within:ring-1 focus-within:ring-[#2481cc] transition-all">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Write a message..."
                    disabled={isSending || isUploading}
                    className="w-full bg-transparent text-[14px] text-[#f5f5f5] placeholder-[#708499] outline-none"
                  />
                </div>

                {/* Send / Mic Button */}
                {inputText.trim() || selectedFile ? (
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={isSending || isUploading}
                    className="w-10 h-10 rounded-full bg-[#2ea6ff] hover:bg-[#2595e8] active:scale-95 text-white flex items-center justify-center transition-all shadow-md shrink-0"
                    title="Send message"
                  >
                    {isSending || isUploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 ml-0.5" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => toast.info("Hold to record voice message coming in future update")}
                    className="p-2 text-[#708499] hover:text-[#f5f5f5] rounded-full hover:bg-[#202b36] transition-colors shrink-0"
                    title="Voice message"
                  >
                    <Mic className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
