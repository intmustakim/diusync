"use client";

import { CommunityBloodRequest, MatchedDonor } from "@/lib/community-types";
import { Phone, Copy, HeartPulse, Check, ShieldCheck } from "lucide-react";
import { useState } from "react";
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
    <div className="my-2 rounded-2xl bg-gradient-to-b from-rose-50 via-white to-rose-50/50 dark:from-rose-950/40 dark:via-[#1e1c24] dark:to-[#171f28] border-2 border-rose-500/60 p-3.5 sm:p-4 text-gray-900 dark:text-white shadow-xl shadow-rose-950/10 dark:shadow-rose-950/20 max-w-md select-text">
      {/* Top Urgent Header */}
      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-rose-500/20 dark:border-rose-500/30">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-rose-600 flex items-center justify-center text-white shadow-md animate-pulse">
            <HeartPulse className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-rose-600 dark:text-rose-300 leading-tight">
              জরুরি রক্ত প্রয়োজন
            </h4>
            <p className="text-[10px] text-rose-500/80 dark:text-rose-200/70 font-medium">DIU Emergency Blood Alert</p>
          </div>
        </div>
        <div className="px-3 py-1 bg-rose-600 text-white font-black text-sm rounded-xl shadow-md tracking-wider">
          {data.bloodGroup}
        </div>
      </div>

      {/* 8 Information Fields */}
      <div className="space-y-1.5 text-xs text-gray-700 dark:text-[#dce7f3]">
        <div className="flex items-start gap-1.5 py-0.5">
          <span className="font-bold text-gray-900 dark:text-white shrink-0">🤕 রোগীর সমস্যাঃ</span>
          <span className="text-rose-600 dark:text-rose-200 font-semibold">{data.patientIssue}</span>
        </div>
        <div className="flex items-center gap-1.5 py-0.5">
          <span className="font-bold text-gray-900 dark:text-white shrink-0">🩸 রক্তের গ্রুপঃ</span>
          <span className="px-2 py-0.5 bg-rose-500/15 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 font-bold rounded-md border border-rose-500/30">
            {data.bloodGroup}
          </span>
          {data.quantity && (
            <>
              <span className="text-gray-400 dark:text-[#708499]">•</span>
              <span className="font-bold text-gray-900 dark:text-white shrink-0">🧪 পরিমাণঃ</span>
              <span className="text-gray-900 dark:text-white font-medium">{data.quantity}</span>
            </>
          )}
        </div>
        {data.hemoglobin && (
          <div className="flex items-center gap-1.5 py-0.5">
            <span className="font-bold text-gray-900 dark:text-white shrink-0">💊 হিমোগ্লোবিন/প্লাটিলেটঃ</span>
            <span className="text-gray-900 dark:text-white font-medium">{data.hemoglobin}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5 py-0.5">
          <span className="font-bold text-gray-900 dark:text-white shrink-0">⏰ সময়ঃ</span>
          <span className="text-amber-600 dark:text-amber-300 font-semibold">{data.donationTime}</span>
          <span className="text-gray-400 dark:text-[#708499]">•</span>
          <span className="font-bold text-gray-900 dark:text-white shrink-0">📆 তারিখঃ</span>
          <span className="text-amber-600 dark:text-amber-300 font-semibold">{data.donationDate}</span>
        </div>
        <div className="flex items-start gap-1.5 py-0.5">
          <span className="font-bold text-gray-900 dark:text-white shrink-0">🏥 হাসপাতালঃ</span>
          <span className="text-gray-900 dark:text-white font-medium">{data.hospital}</span>
        </div>
        <div className="flex items-center gap-1.5 py-0.5">
          <span className="font-bold text-gray-900 dark:text-white shrink-0">📞 যোগাযোগঃ</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-bold tracking-wide">{data.contact}</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-rose-500/20">
        <a
          href={`tel:${data.contact}`}
          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
        >
          <Phone className="h-3.5 w-3.5" />
          <span>সরাসরি কল করুন</span>
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-[#242f3d] dark:hover:bg-[#2c3b4c] text-gray-800 dark:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border border-gray-200 dark:border-transparent"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "কপি হয়েছে" : "কপি"}</span>
        </button>
      </div>
    </div>
  );
}

interface MatchedDonorsCardProps {
  bloodGroup: string;
  donors: MatchedDonor[];
}

export function MatchedDonorsCard({ bloodGroup, donors }: MatchedDonorsCardProps) {
  return (
    <div className="my-2 rounded-2xl bg-blue-50/90 dark:bg-[#142232] border border-blue-200 dark:border-[#2b5278] p-3.5 sm:p-4 text-gray-900 dark:text-white shadow-lg max-w-md select-text">
      {/* Bot Header */}
      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-blue-200/60 dark:border-[#243547]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-blue-600 dark:bg-[#2b5278] flex items-center justify-center text-lg text-white">
            🤖
          </div>
          <div>
            <h4 className="text-xs font-bold text-gray-900 dark:text-white leading-tight">
              DIU Sync Assistant • ম্যাচিং ডোনার
            </h4>
            <p className="text-[10px] text-gray-600 dark:text-[#708499]">
              ডেটাবেজে {donors.length} জন {bloodGroup} ডোনার পাওয়া গেছে
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
          <ShieldCheck className="h-3 w-3" />
          <span>ব্যক্তিগত</span>
        </span>
      </div>

      {/* Donors List */}
      <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
        {donors.map((d) => (
          <div
            key={d.id}
            className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-[#1c2e42] border border-blue-100 dark:border-[#2b415a]/50 text-xs shadow-xs"
          >
            <div className="min-w-0 pr-2">
              <p className="font-bold text-gray-900 dark:text-white truncate">{d.name}</p>
              <p className="text-[10px] text-gray-500 dark:text-[#8ca1b7] truncate">
                {d.department ? `${d.department}` : ""} {d.batch ? `• Batch ${d.batch}` : ""}
              </p>
            </div>
            <a
              href={`tel:${d.phone}`}
              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors shadow-xs"
            >
              <Phone className="h-3 w-3" />
              <span>কল</span>
            </a>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-gray-500 dark:text-[#708499] mt-2 pt-2 border-t border-blue-200/60 dark:border-[#243547] text-center font-medium">
        🔒 গোপনীয়তার স্বার্থে এই তালিকাটি শুধুমাত্র আপনার একাউন্টে দেখানো হচ্ছে।
      </p>
    </div>
  );
}
