"use client";

import { CommunityPoll } from "@/lib/community-types";
import { Check, BarChart2 } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface CommunityPollCardProps {
  poll: CommunityPoll;
  currentUserId?: string;
  onVote: (optionId: string) => void;
}

export function CommunityPollCard({ poll, currentUserId, onVote }: CommunityPollCardProps) {
  const totalVotes = poll.options.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0);
  const hasVoted = Boolean(
    currentUserId && poll.options.some((opt) => opt.votes?.includes(currentUserId))
  );

  return (
    <Card className="my-2 max-w-md bg-card/95 text-card-foreground border-border/70 shadow-sm rounded-2xl select-none overflow-hidden">
      <CardHeader className="p-3.5 pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <BarChart2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <CardTitle className="text-sm font-bold leading-snug text-foreground">
              {poll.question}
            </CardTitle>
          </div>
          <Badge variant="secondary" className="text-[10px] shrink-0 font-bold px-2 py-0.5">
            Poll
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-3.5 pt-1 space-y-2.5">
        {poll.options.map((option) => {
          const voteCount = option.votes?.length || 0;
          const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isMyVote = currentUserId && option.votes?.includes(currentUserId);

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onVote(option.id)}
              className={`w-full text-left relative overflow-hidden rounded-xl border p-2.5 transition-all cursor-pointer group flex flex-col gap-1.5 ${
                isMyVote
                  ? "border-primary/60 bg-primary/10 shadow-xs"
                  : "border-border/50 bg-muted/30 hover:border-primary/40 hover:bg-muted/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      isMyVote
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/40 group-hover:border-primary/60"
                    }`}
                  >
                    {isMyVote && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                  <span
                    className={`truncate text-xs ${
                      isMyVote ? "text-primary font-bold" : "text-foreground font-medium"
                    }`}
                  >
                    {option.text}
                  </span>
                </div>

                {hasVoted && (
                  <span className="text-[11px] font-bold text-muted-foreground shrink-0">
                    {percentage}%
                  </span>
                )}
              </div>

              {hasVoted && (
                <Progress
                  value={percentage}
                  className={`h-1.5 ${isMyVote ? "bg-primary/20" : "bg-muted"}`}
                />
              )}
            </button>
          );
        })}
      </CardContent>

      <CardFooter className="p-3.5 pt-0 flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/40">
        <span>
          {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
        </span>
        <span>{hasVoted ? "Click to change vote" : "Click an option to vote"}</span>
      </CardFooter>
    </Card>
  );
}
