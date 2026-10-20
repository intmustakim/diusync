"use client";

import { Pin, X } from "lucide-react";

interface TelegramPinnedBannerProps {
  pinnedMessageId?: string | null;
  pinnedMessageText?: string | null;
  pinnedMessageAuthor?: string | null;
  isAdmin: boolean;
  onJumpToMessage: (messageId: string) => void;
  onUnpin: () => void;
}

export function TelegramPinnedBanner({
  pinnedMessageId,
  pinnedMessageText,
  pinnedMessageAuthor,
  isAdmin,
  onJumpToMessage,
  onUnpin,
}: TelegramPinnedBannerProps) {
  if (!pinnedMessageId || !pinnedMessageText) return null;

  return (
    <div className="bg-white/95 dark:bg-[#17212b]/95 backdrop-blur-md border-b border-[#e5e7eb] dark:border-[#242f3d] px-3 sm:px-4 py-2 flex items-center justify-between gap-2.5 shrink-0 z-20 transition-all shadow-sm">
      {/* Clickable Area */}
      <button
        type="button"
        onClick={() => onJumpToMessage(pinnedMessageId)}
        className="flex-1 flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity"
      >
        <div className="w-1 h-7 rounded-full bg-amber-400 shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-500 dark:text-amber-400 leading-tight">
            <Pin className="h-3 w-3 shrink-0" />
            <span>Pinned Message</span>
            {pinnedMessageAuthor && (
              <span className="text-gray-500 dark:text-[#708499] font-normal">• {pinnedMessageAuthor}</span>
            )}
          </div>
          <p className="text-xs text-gray-900 dark:text-white truncate leading-tight mt-0.5">
            {pinnedMessageText}
          </p>
        </div>
      </button>

      {/* Admin Unpin Button */}
      {isAdmin && (
        <button
          type="button"
          onClick={onUnpin}
          className="p-1.5 text-gray-400 hover:text-gray-800 dark:text-[#708499] dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors shrink-0"
          title="Unpin message"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
