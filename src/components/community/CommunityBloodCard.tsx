"use client";

import { CommunityBloodRequest, MatchedDonor } from "@/lib/community-types";
import { Phone, Copy, HeartPulse, Check, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface CommunityBloodCardProps {
  data: CommunityBloodRequest;
}

export function CommunityBloodCard({ data }: CommunityBloodCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!data.contact) return;
    navigator.clipboard.writeText(data.contact);
    setCopied(true);
    toast.success("নম্বর কপি করা হয়েছে: " + data.contact);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="my-2 max-w-md bg-gradient-to-b from-rose-500/10 via-card to-card border-2 border-rose-500/50 shadow-md rounded-2xl select-none overflow-hidden">
      {/* Top Urgent Header */}
      <CardHeader className="p-3.5 pb-2.5 border-b border-rose-500/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-rose-600 flex items-center justify-center text-white shadow-md animate-pulse">
              <HeartPulse className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-extrabold text-rose-600 dark:text-rose-400 leading-tight">
                জরুরি রক্ত প্রয়োজন
              </CardTitle>
              <p className="text-[10px] text-muted-foreground font-medium">DIU Emergency Blood Alert</p>
            </div>
          </div>
          <Badge className="bg-rose-600 hover:bg-rose-700 text-white font-black text-xs px-2.5 py-1 tracking-wider">
            {data.bloodGroup}
          </Badge>
        </div>
      </CardHeader>

      {/* Information Fields */}
      <CardContent className="p-3.5 space-y-1.5 text-xs text-foreground">
        <div className="flex items-start gap-1.5 py-0.5">
          <span className="font-bold text-foreground shrink-0">🤕 রোগীর সমস্যাঃ</span>
          <span className="text-rose-600 dark:text-rose-300 font-semibold">{data.patientIssue}</span>
        </div>
        <div className="flex items-center gap-1.5 py-0.5">
          <span className="font-bold text-foreground shrink-0">🩸 রক্তের গ্রুপঃ</span>
          <Badge variant="outline" className="border-rose-500/40 text-rose-600 dark:text-rose-300 font-bold bg-rose-500/10">
            {data.bloodGroup}
          </Badge>
          {data.quantity && (
            <>
              <span className="text-muted-foreground">•</span>
              <span className="font-bold text-foreground shrink-0">🧪 পরিমাণঃ</span>
              <span className="text-foreground font-medium">{data.quantity}</span>
            </>
          )}
        </div>
        {data.hemoglobin && (
          <div className="flex items-center gap-1.5 py-0.5">
            <span className="font-bold text-foreground shrink-0">💊 হিমোগ্লোবিন/প্লাটিলেটঃ</span>
            <span className="text-foreground font-medium">{data.hemoglobin}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5 py-0.5">
          <span className="font-bold text-foreground shrink-0">⏰ সময়ঃ</span>
          <span className="text-amber-600 dark:text-amber-400 font-semibold">{data.donationTime}</span>
          <span className="text-muted-foreground">•</span>
          <span className="font-bold text-foreground shrink-0">📆 তারিখঃ</span>
          <span className="text-amber-600 dark:text-amber-400 font-semibold">{data.donationDate}</span>
        </div>
        <div className="flex items-start gap-1.5 py-0.5">
          <span className="font-bold text-foreground shrink-0">🏥 হাসপাতালঃ</span>
          <span className="text-foreground font-medium">{data.hospital}</span>
        </div>
        <div className="flex items-center gap-1.5 py-0.5">
          <span className="font-bold text-foreground shrink-0">📞 যোগাযোগঃ</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-bold tracking-wide">{data.contact}</span>
        </div>
      </CardContent>

      {/* Action Buttons */}
      <CardFooter className="p-3.5 pt-2.5 border-t border-border/40 flex items-center gap-2">
        <Button
          asChild
          size="sm"
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5 h-9"
        >
          <a href={`tel:${data.contact}`}>
            <Phone className="h-3.5 w-3.5" />
            <span>সরাসরি কল করুন</span>
          </a>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="text-xs font-semibold gap-1.5 h-9"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "কপি হয়েছে" : "কপি"}</span>
        </Button>
      </CardFooter>
    </Card>
  );
}

interface MatchedDonorsCardProps {
  bloodGroup: string;
  donors: MatchedDonor[];
}

export function MatchedDonorsCard({ bloodGroup, donors }: MatchedDonorsCardProps) {
  return (
    <Card className="my-2 max-w-md bg-card/95 text-card-foreground border-border/70 shadow-sm rounded-2xl select-none overflow-hidden">
      <CardHeader className="p-3.5 pb-2.5 border-b border-border/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center text-lg text-primary">
              🤖
            </div>
            <div>
              <CardTitle className="text-xs font-bold leading-tight text-foreground">
                DIU Sync Assistant • ম্যাচিং ডোনার
              </CardTitle>
              <p className="text-[10px] text-muted-foreground">
                ডেটাবেজে {donors.length} জন {bloodGroup} ডোনার পাওয়া গেছে
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10 gap-1 font-semibold">
            <ShieldCheck className="h-3 w-3" />
            <span>ব্যক্তিগত</span>
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-3.5 space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
        {donors.map((d) => (
          <div
            key={d.id}
            className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/50 text-xs shadow-xs"
          >
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground truncate">{d.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">
                {d.department ? `${d.department}` : ""} {d.batch ? `• Batch ${d.batch}` : ""}
              </p>
            </div>
            <Button
              asChild
              size="sm"
              className="h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold gap-1 shrink-0"
            >
              <a href={`tel:${d.phone}`}>
                <Phone className="h-3 w-3" />
                <span>কল</span>
              </a>
            </Button>
          </div>
        ))}
      </CardContent>

      <CardFooter className="p-2.5 pt-0 border-t border-border/40 text-center justify-center">
        <p className="text-[10px] text-muted-foreground font-medium">
          🔒 গোপনীয়তার স্বার্থে এই তালিকাটি শুধুমাত্র আপনার একাউন্টে দেখানো হচ্ছে।
        </p>
      </CardFooter>
    </Card>
  );
}
