"use client";

import { CommunityPoll } from "@/lib/community-types";
import { Check, BarChart2 } from "lucide-react";

interface CommunityPollCardProps {
  poll: CommunityPoll;
  currentUserId?: string;
  onVote: (optionId: string) => void;
}

export function CommunityPollCard({ poll, currentUserId, onVote }: CommunityPollCardProps) {
  // Total votes calculation
  const totalVotes = poll.options.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0);
  const hasVoted = Boolean(
    currentUserId && poll.options.some((opt) => opt.votes?.includes(currentUserId))
  );

  return (
    <div className="my-2 rounded-2xl bg-white dark:bg-[#17212b] border border-gray-200 dark:border-[#242f3d] p-3.5 sm:p-4 text-gray-900 dark:text-white max-w-md shadow-md select-none">
      {/* Question Header */}
      <div className="flex items-start gap-2 mb-3">
        <BarChart2 className="h-4 w-4 text-[#2481cc] dark:text-[#2ea6ff] shrink-0 mt-0.5" />
        <h4 className="text-sm font-bold text-gray-900 dark:text-white leading-snug">{poll.question}</h4>
      </div>

      {/* Options List */}
      <div className="space-y-2">
        {poll.options.map((option) => {
          const voteCount = option.votes?.length || 0;
          const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isMyVote = currentUserId && option.votes?.includes(currentUserId);

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onVote(option.id)}
              className={`w-full text-left relative overflow-hidden rounded-xl border p-2.5 transition-all flex items-center justify-between text-xs cursor-pointer ${
                isMyVote
                  ? "border-[#2481cc] dark:border-[#2ea6ff] bg-blue-50/80 dark:bg-[#243447]/60"
                  : "border-gray-200 dark:border-[#242f3d] bg-gray-50 dark:bg-[#202b36] hover:border-blue-400 dark:hover:border-[#2b5278]"
              }`}
            >
              {/* Animated Progress Fill Bar */}
              {hasVoted && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-300 pointer-events-none ${
                    isMyVote ? "bg-blue-500/15 dark:bg-[#2ea6ff]/25" : "bg-gray-300/30 dark:bg-[#2b5278]/20"
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              )}

              {/* Option Text and Checkmark */}
              <div className="flex items-center gap-2 relative z-10 min-w-0 pr-2">
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    isMyVote
                      ? "border-[#2481cc] bg-[#2481cc] dark:border-[#2ea6ff] dark:bg-[#2ea6ff] text-white"
                      : "border-gray-400 dark:border-[#708499]"
                  }`}
                >
                  {isMyVote && <Check className="h-3 w-3 stroke-[3]" />}
                </div>
                <span className={`truncate font-medium ${isMyVote ? "text-[#2481cc] dark:text-[#2ea6ff] font-bold" : "text-gray-800 dark:text-white"}`}>
                  {option.text}
                </span>
              </div>

              {/* Vote Percentage / Count */}
              {hasVoted && (
                <div className="relative z-10 shrink-0 text-right">
                  <span className="font-bold text-gray-500 dark:text-[#8ca1b7] text-[11px]">{percentage}%</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-[#708499] mt-3 pt-2 border-t border-gray-100 dark:border-[#242f3d]">
        <span>{totalVotes} {totalVotes === 1 ? "vote" : "votes"}</span>
        <span>{hasVoted ? "Click to change vote" : "Click an option to vote"}</span>
      </div>
    </div>
  );
}
