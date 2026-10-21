"use client";

import React from "react";
import {
  Bell,
  Building2,
  FolderOpen,
  Eye,
  FileText,
  Download,
  Calendar,
  ExternalLink,
  ChevronRight,
  Info,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/lib/notice-utils";

interface CommunityNoticeCardProps {
  notice: Notice;
  views?: number;
  onOpenDetail: () => void;
}

export function CommunityNoticeCard({
  notice,
  views = 0,
  onOpenDetail,
}: CommunityNoticeCardProps) {
  const dateParts = notice.create_at ? notice.create_at.split(" ") : [];
  const day = dateParts[0] || "";
  const monthYear = `${dateParts[1] || ""} ${dateParts[2]?.replace(",", "") || ""}`;

  return (
    <Card
      onClick={onOpenDetail}
      className="w-full max-w-lg border border-border/70 hover:border-primary/50 bg-card/95 dark:bg-card/90 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden cursor-pointer group select-none text-foreground"
    >
      {/* Top Banner Tag */}
      <div className="bg-primary/10 border-b border-primary/20 px-3.5 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 font-bold text-primary">
          <Bell className="w-3.5 h-3.5 animate-pulse" />
          <span>DIU Official Academic Notice</span>
        </div>
        <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {notice.create_at}
        </span>
      </div>

      <CardContent className="p-3.5 sm:p-4 space-y-2.5">
        {/* Title */}
        <h4 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
          {notice.title}
        </h4>

        {/* Metadata Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {notice.department && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-muted/60 text-[11px] font-medium text-foreground truncate max-w-[240px]">
              <Building2 className="w-3 h-3 text-sky-500 shrink-0" />
              <span className="truncate">{notice.department}</span>
            </span>
          )}

          {notice.notice_category && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-muted/60 text-[11px] font-medium text-foreground">
              <FolderOpen className="w-3 h-3 text-amber-500 shrink-0" />
              <span>{notice.notice_category}</span>
            </span>
          )}

          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted/40 text-[11px] font-semibold text-muted-foreground ml-auto">
            <Eye className="w-3 h-3 text-primary" />
            <span>{views} views</span>
          </span>
        </div>

        {/* Attached Files List Preview (if any) */}
        {notice.noticeFiles && notice.noticeFiles.length > 0 && (
          <div className="p-2 rounded-xl bg-muted/30 border border-border/50 space-y-1.5">
            <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3 h-3 text-primary" />
              <span>Attached Documents ({notice.noticeFiles.length})</span>
            </div>
            <div className="space-y-1">
              {notice.noticeFiles.slice(0, 2).map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded-lg bg-card/80 border border-border/40"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="truncate font-medium text-foreground text-[11px]">
                    {file.file_title}
                  </span>
                  <a
                    href={file.file_name}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary/80 shrink-0 ml-1"
                  >
                    <Download className="w-3 h-3" />
                    Download
                  </a>
                </div>
              ))}
              {notice.noticeFiles.length > 2 && (
                <p className="text-[10px] text-muted-foreground text-center">
                  +{notice.noticeFiles.length - 2} more files inside
                </p>
              )}
            </div>
          </div>
        )}

        {/* Action Button */}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="w-full rounded-xl text-xs font-bold gap-2 group-hover:bg-primary group-hover:text-primary-foreground transition-all cursor-pointer shadow-xs"
        >
          <span>📄 বিস্তারিত নোটিশ পড়ুন / Read Full Notice</span>
          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Button>
      </CardContent>
    </Card>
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
  const isWarning = broadcast.type === "warning";
  const isSuccess = broadcast.type === "success";

  return (
    <Card
      onClick={onOpenDetail}
      className={`w-full max-w-lg border shadow-sm transition-all rounded-2xl overflow-hidden cursor-pointer select-none text-foreground ${
        isWarning
          ? "border-amber-500/40 bg-amber-500/5 hover:border-amber-500/60"
          : isSuccess
          ? "border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500/60"
          : "border-blue-500/40 bg-blue-500/5 hover:border-blue-500/60"
      }`}
    >
      <div
        className={`px-3.5 py-2 flex items-center justify-between text-xs border-b ${
          isWarning
            ? "bg-amber-500/15 border-amber-500/25 text-amber-800 dark:text-amber-200"
            : isSuccess
            ? "bg-emerald-500/15 border-emerald-500/25 text-emerald-800 dark:text-emerald-200"
            : "bg-blue-500/15 border-blue-500/25 text-blue-800 dark:text-blue-200"
        }`}
      >
        <div className="flex items-center gap-1.5 font-bold">
          {isWarning ? (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          ) : isSuccess ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <Info className="w-3.5 h-3.5 text-blue-500" />
          )}
          <span>DIU Sync Official Broadcast</span>
        </div>
        <span className="text-[11px] font-semibold opacity-75">
          {new Date(broadcast.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}
        </span>
      </div>

      <CardContent className="p-3.5 sm:p-4 space-y-2">
        <h4 className="text-sm sm:text-base font-bold text-foreground leading-snug">
          {broadcast.title}
        </h4>
        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
          {broadcast.message}
        </p>
      </CardContent>
    </Card>
  );
}
