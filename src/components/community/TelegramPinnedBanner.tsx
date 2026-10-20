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
    <div className="bg-card/90 backdrop-blur-md border-b border-border/40 px-3 sm:px-4 py-2 flex items-center justify-between gap-2.5 shrink-0 z-20 transition-all shadow-sm">
      {/* Clickable Area */}
      <button
        type="button"
        onClick={() => onJumpToMessage(pinnedMessageId)}
        className="flex-1 flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity"
      >
        <div className="w-1 h-7 rounded-full bg-amber-500 shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-500 dark:text-amber-400 leading-tight">
            <Pin className="h-3 w-3 shrink-0" />
            <span>Pinned Message</span>
            {pinnedMessageAuthor && (
              <span className="text-muted-foreground font-normal">• {pinnedMessageAuthor}</span>
            )}
          </div>
          <p className="text-xs text-foreground truncate leading-tight mt-0.5">
            {pinnedMessageText}
          </p>
        </div>
      </button>

      {/* Admin Unpin Button */}
      {isAdmin && (
        <button
          type="button"
          onClick={onUnpin}
          className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted/60 transition-colors shrink-0"
          title="Unpin message"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
