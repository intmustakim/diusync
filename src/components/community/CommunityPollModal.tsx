"use client";

import { useState } from "react";
import { BarChart3, Plus, Trash2, Loader2 } from "lucide-react";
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

interface CommunityPollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (question: string, options: string[]) => Promise<boolean>;
}

export function CommunityPollModal({ isOpen, onClose, onSubmit }: CommunityPollModalProps) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddOption = () => {
    if (options.length >= 8) {
      toast.error("সর্বোচ্চ ৮টি অপশন যোগ করা যাবে");
      return;
    }
    setOptions([...options, ""]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) {
      toast.error("কমপক্ষে ২টি অপশন থাকতে হবে");
      return;
    }
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleOptionChange = (text: string, index: number) => {
    const updated = [...options];
    updated[index] = text;
    setOptions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      toast.error("পোলের প্রশ্ন লিখুন");
      return;
    }
    const valid = options.map((o) => o.trim()).filter(Boolean);
    if (valid.length < 2) {
      toast.error("কমপক্ষে ২টি অপশন পূরণ করতে হবে");
      return;
    }

    setIsSubmitting(true);
    const success = await onSubmit(question.trim(), valid);
    setIsSubmitting(false);

    if (success) {
      setQuestion("");
      setOptions(["", ""]);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-6 bg-card text-card-foreground border border-border/70 rounded-3xl shadow-lift max-h-[90vh] overflow-y-auto custom-scrollbar">
        <DialogHeader className="space-y-2 pb-2 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold flex items-center gap-2">
                <span>নতুন পোল তৈরি করুন</span>
                <Badge variant="secondary" className="text-[10px] font-bold">
                  Poll
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                কমিউনিটি মেম্বারদের মতামত সংগ্রহ ও ভোটিং
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-xs">
          {/* Poll Question */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              প্রশ্ন বা বিষয়বস্তু *
            </Label>
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="যেমন: শুক্রবার মেকআপ ক্লাস কখন হবে?"
              className="h-10 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-primary/40 placeholder:text-muted-foreground"
            />
          </div>

          {/* Poll Options */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">
              অপশনসমূহ (কমপক্ষে ২টি) *
            </Label>
            <div className="space-y-2">
              {options.map((opt, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="text-xs font-bold text-muted-foreground w-4 text-center">
                    {index + 1}.
                  </span>
                  <Input
                    value={opt}
                    onChange={(e) => handleOptionChange(e.target.value, index)}
                    placeholder={`অপশন ${index + 1}`}
                    className="h-9 text-xs rounded-xl bg-muted/40 border-border/50 focus-visible:ring-primary/40 flex-1"
                  />
                  {options.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveOption(index)}
                      className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            {options.length < 8 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddOption}
                className="w-full text-xs font-semibold border-dashed gap-1.5 mt-2 rounded-xl text-primary hover:text-primary hover:bg-primary/5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>আরও একটি অপশন যোগ করুন</span>
              </Button>
            )}
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/40">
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
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5 shadow-md shadow-primary/20"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>তৈরি হচ্ছে...</span>
                </>
              ) : (
                <span>পোল প্রকাশ করুন 📊</span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
