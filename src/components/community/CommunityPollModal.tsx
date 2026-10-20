"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, BarChart3, Plus, Trash2 } from "lucide-react";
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

  if (!isOpen) return null;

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
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-md bg-white dark:bg-[#17212b] border border-gray-200 dark:border-[#242f3d] rounded-2xl shadow-2xl p-5 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto custom-scrollbar"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-[#242f3d]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-blue-500/15 flex items-center justify-center text-[#2481cc] dark:text-[#2ea6ff]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white leading-tight">নতুন পোল তৈরি করুন</h3>
                <p className="text-[11px] text-gray-500 dark:text-[#708499] leading-tight font-medium">
                  কমিউনিটি মেম্বারদের মতামত সংগ্রহ ও ভোটিং
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-700 dark:text-[#708499] dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 pt-4 text-xs">
            {/* Poll Question */}
            <div>
              <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block mb-1.5">
                প্রশ্ন বা বিষয়বস্তু *
              </label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="যেমন: শুক্রবার মেকআপ ক্লাস কখন হবে?"
                className="w-full bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-[#2481cc] text-sm"
              />
            </div>

            {/* Poll Options */}
            <div className="space-y-2">
              <label className="text-gray-700 dark:text-[#8ca1b7] font-semibold block">
                অপশনসমূহ (কমপক্ষে ২টি) *
              </label>
              {options.map((opt, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-gray-400 dark:text-[#708499] w-4 text-center">
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(e.target.value, index)}
                    placeholder={`অপশন ${index + 1}`}
                    className="flex-1 bg-gray-50 dark:bg-[#242f3d] text-gray-900 dark:text-white px-3 py-2 rounded-xl border border-gray-300 dark:border-[#2b3a4a] outline-none focus:ring-1 focus:ring-[#2481cc]"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(index)}
                      className="p-2 text-gray-400 hover:text-rose-500 dark:text-[#708499] dark:hover:text-rose-400 rounded-lg hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}

              {options.length < 8 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="w-full py-2 border border-dashed border-gray-300 dark:border-[#2b3a4a] hover:border-[#2481cc] dark:hover:border-[#2ea6ff] text-[#2481cc] dark:text-[#2ea6ff] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors mt-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>আরও একটি অপশন যোগ করুন</span>
                </button>
              )}
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200 dark:border-[#242f3d]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-[#708499] hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-[#202b36] transition-colors"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-bold text-white rounded-xl bg-[#2481cc] hover:bg-[#1e6fb3] dark:bg-[#2ea6ff] dark:hover:bg-[#2595e8] transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50"
              >
                <span>{isSubmitting ? "তৈরি হচ্ছে..." : "পোল প্রকাশ করুন 📊"}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
