"use client";

import React from "react";
import { FileText, Download, Calendar } from "lucide-react";
import { Notice, getMaskedNoticeFileUrl } from "@/lib/notice-utils";
import { toast } from "sonner";

interface CommunityNoticeCardProps {
  notice: Notice;
  views?: number;
  onOpenDetail: () => void;
}

export function CommunityNoticeCard({
  notice,
  onOpenDetail,
}: CommunityNoticeCardProps) {
  const hasFiles = notice.noticeFiles && notice.noticeFiles.length > 0;
  const primaryFile = hasFiles ? notice.noticeFiles[0] : null;

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (primaryFile && primaryFile.file_name) {
      window.open(getMaskedNoticeFileUrl(primaryFile.file_name, primaryFile.file_title || notice.title), "_blank");
    } else {
      toast.info("No file attached to this notice. Click Details to view description.");
    }
  };

  return (
    <div className="w-full max-w-sm pt-0.5 select-none text-foreground space-y-2">
      {/* Static Message Content */}
      <div className="space-y-1">
        <h4 className="text-[14px] font-bold text-foreground leading-snug">
          {notice.title}
        </h4>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          {notice.create_at && (
            <span className="flex items-center gap-1 font-medium">
              <Calendar className="w-3 h-3 text-muted-foreground/80" />
              <span>{notice.create_at}</span>
            </span>
          )}
          {notice.department && (
            <>
              <span className="opacity-50">•</span>
              <span className="truncate max-w-[170px] font-medium text-foreground/80">
                {notice.department}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Two Simple Buttons: Details and Download */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/40">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetail();
          }}
          className="py-1.5 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-primary/25 active:scale-95 cursor-pointer shadow-xs"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Details</span>
        </button>

        {primaryFile ? (
          <a
            href={getMaskedNoticeFileUrl(primaryFile.file_name, primaryFile.file_title || notice.title)}
            target="_blank"
            rel="noopener noreferrer"
            download
            onClick={(e) => e.stopPropagation()}
            className="py-1.5 px-3 rounded-xl bg-muted/60 hover:bg-muted text-foreground text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-border/50 active:scale-95 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-primary" />
            <span>Download</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={handleDownload}
            className="py-1.5 px-3 rounded-xl bg-muted/40 hover:bg-muted/70 text-muted-foreground hover:text-foreground text-xs font-semibold transition-all flex items-center justify-center gap-1.5 border border-border/40 active:scale-95 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
        )}
      </div>
    </div>
  );
}

interface CommunityBroadcastCardProps {
  broadcast: any;
  onOpenDetail?: () => void;
}

export function CommunityBroadcastCard({
  broadcast,
  onOpenDetail,
}: CommunityBroadcastCardProps) {
  const hasLink = Boolean(broadcast.link || broadcast.image);

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (broadcast.link) {
      window.open(broadcast.link, "_blank");
    } else if (broadcast.image) {
      window.open(broadcast.image, "_blank");
    } else {
      toast.info("No downloadable file attached to this broadcast.");
    }
  };

  return (
    <div className="w-full max-w-sm pt-0.5 select-none text-foreground space-y-2">
      {/* Static Message Content */}
      <div className="space-y-1">
        <h4 className="text-[14px] font-bold text-foreground leading-snug">
          {broadcast.title}
        </h4>
        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line line-clamp-3">
          {broadcast.message}
        </p>
        <div className="text-[11px] text-muted-foreground/80 font-medium">
          {new Date(broadcast.createdAt).toLocaleDateString([], {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </div>
      </div>

      {/* Two Simple Buttons: Details and Download */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/40">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetail?.();
          }}
          className="py-1.5 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-primary/25 active:scale-95 cursor-pointer shadow-xs"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Details</span>
        </button>

        {hasLink ? (
          <a
            href={broadcast.link || broadcast.image}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="py-1.5 px-3 rounded-xl bg-muted/60 hover:bg-muted text-foreground text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-border/50 active:scale-95 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-primary" />
            <span>Download</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={handleDownload}
            className="py-1.5 px-3 rounded-xl bg-muted/40 hover:bg-muted/70 text-muted-foreground hover:text-foreground text-xs font-semibold transition-all flex items-center justify-center gap-1.5 border border-border/40 active:scale-95 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
        )}
      </div>
    </div>
  );
}
