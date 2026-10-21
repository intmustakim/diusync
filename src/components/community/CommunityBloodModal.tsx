"use client";

import { useState } from "react";
import { HeartHandshake, Phone, Hospital, Calendar, Clock, Activity, Droplets, Loader2 } from "lucide-react";
import { CommunityBloodRequest } from "@/lib/community-types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface CommunityBloodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CommunityBloodRequest) => Promise<boolean>;
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export function CommunityBloodModal({ isOpen, onClose, onSubmit }: CommunityBloodModalProps) {
  const [formData, setFormData] = useState<CommunityBloodRequest>({
    patientIssue: "",
    bloodGroup: "O+",
    quantity: "১ ব্যাগ",
    hemoglobin: "",
    donationTime: "যেকোনো সময়",
    donationDate: "জরুরি / আজকে",
    hospital: "",
    contact: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.patientIssue.trim()) {
      toast.error("রোগীর সমস্যা উল্লেখ করুন");
      return;
    }
    if (!formData.hospital.trim()) {
      toast.error("হাসপাতালের নাম ও লোকেশন দিন");
      return;
    }
    if (!formData.contact.trim()) {
      toast.error("যোগাযোগের জন্য ফোন নম্বর দিন");
      return;
    }

    setIsSubmitting(true);
    const success = await onSubmit(formData);
    setIsSubmitting(false);

    if (success) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg p-6 bg-card text-card-foreground border border-border/70 rounded-3xl shadow-lift max-h-[92vh] overflow-y-auto custom-scrollbar">
        <DialogHeader className="space-y-2 pb-2 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold flex items-center gap-2">
                <span>জরুরি রক্ত রিকোয়েস্ট</span>
                <Badge variant="destructive" className="text-[10px] uppercase font-bold tracking-wider">
                  Emergency
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                কমিউনিটিতে প্রচার ও ম্যাচিং ডোনারদের নোটিফাই করুন
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-xs">
          {/* Blood Group Select */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
              <Droplets className="h-3.5 w-3.5 text-rose-500" />
              <span>রক্তের গ্রুপ নির্বাচন করুন *</span>
            </Label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {BLOOD_GROUPS.map((bg) => {
                const isSelected = formData.bloodGroup === bg;
                return (
                  <Button
                    key={bg}
                    type="button"
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFormData({ ...formData, bloodGroup: bg })}
                    className={`h-9 font-bold transition-all text-xs ${
                      isSelected
                        ? "bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-900/30 scale-105"
                        : "hover:border-rose-500/40 hover:text-rose-500"
                    }`}
                  >
                    {bg}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Patient Issue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                🧪 রক্তের পরিমাণ
              </Label>
              <Input
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder="যেমন: ১ ব্যাগ, ২ ব্যাগ"
                className="h-10 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-rose-500/40"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1 text-foreground">
                <Activity className="h-3.5 w-3.5 text-rose-500" />
                <span>রোগীর সমস্যা *</span>
              </Label>
              <Input
                value={formData.patientIssue}
                onChange={(e) => setFormData({ ...formData, patientIssue: e.target.value })}
                placeholder="যেমন: সার্জারি, ডেঙ্গু, ডেলিভারি"
                className="h-10 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-rose-500/40"
              />
            </div>
          </div>

          {/* Hemoglobin & Donation Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                💊 হিমোগ্লোবিন / প্লাটিলেট
              </Label>
              <Input
                value={formData.hemoglobin}
                onChange={(e) => setFormData({ ...formData, hemoglobin: e.target.value })}
                placeholder="যেমন: ৭.২ gm/dL"
                className="h-10 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-rose-500/40"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1 text-foreground">
                <Clock className="h-3.5 w-3.5 text-amber-500" />
                <span>রক্তদানের সময়</span>
              </Label>
              <Input
                value={formData.donationTime}
                onChange={(e) => setFormData({ ...formData, donationTime: e.target.value })}
                placeholder="যেমন: সকাল ১০:০০ টা / জরুরি"
                className="h-10 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-amber-500/40"
              />
            </div>
          </div>

          {/* Date & Hospital */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1 text-foreground">
                <Calendar className="h-3.5 w-3.5 text-blue-500" />
                <span>রক্তদানের তারিখ</span>
              </Label>
              <Input
                value={formData.donationDate}
                onChange={(e) => setFormData({ ...formData, donationDate: e.target.value })}
                placeholder="যেমন: আজকের মধ্যে / ২০ অক্টোবর"
                className="h-10 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-blue-500/40"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1 text-foreground">
                <Hospital className="h-3.5 w-3.5 text-rose-500" />
                <span>হাসপাতালের নাম ও স্থান *</span>
              </Label>
              <Input
                value={formData.hospital}
                onChange={(e) => setFormData({ ...formData, hospital: e.target.value })}
                placeholder="যেমন: এনাম মেডিকেল, সাভার"
                className="h-10 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-rose-500/40"
              />
            </div>
          </div>

          {/* Contact Number */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold flex items-center gap-1 text-foreground">
              <Phone className="h-3.5 w-3.5 text-emerald-500" />
              <span>যোগাযোগ (মোবাইল নম্বর) *</span>
            </Label>
            <Input
              value={formData.contact}
              onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
              placeholder="যেমন: 017xxxxxxxx, 018xxxxxxxx"
              className="h-10 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-emerald-500/40 font-semibold"
            />
          </div>

          {/* Info notice */}
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed font-medium">
            🔔 <strong>স্বয়ংক্রিয় সহায়তা:</strong> আবেদন সাবমিট করার সাথে সাথে DIU Sync Bot আমাদের ডেটাবেজ চেক করে ম্যাচিং ডোনারদের তালিকা <strong>শুধুমাত্র আপনার চ্যাটে</strong> পাঠাবে এবং সকল সাবস্ক্রাইবারদের কাছে Firebase পুশ নোটিফিকেশন যাবে।
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-xs"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 shadow-md shadow-rose-900/25"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>পোস্ট হচ্ছে...</span>
                </>
              ) : (
                <span>জরুরি রক্ত রিকোয়েস্ট পাঠান 🩸</span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
