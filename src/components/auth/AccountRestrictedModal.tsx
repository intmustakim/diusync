"use client";

import React from "react";
import { ShieldAlert, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useSiteConfig } from "@/lib/db";

interface AccountRestrictedModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email?: string | null;
}

export function AccountRestrictedModal({
  open,
  onOpenChange,
  email,
}: AccountRestrictedModalProps) {
  const { config } = useSiteConfig();

  if (!open) return null;

  // Retrieve admin WhatsApp contact from site configuration
  const rawWhatsapp =
    config?.contact?.whatsapp ||
    config?.feedback?.whatsappNumber ||
    config?.promotion?.contactWhatsapp ||
    "+8801700000000";
  const digitsOnly = rawWhatsapp.replace(/[^0-9]/g, "");
  const formattedNumber = digitsOnly.startsWith("88")
    ? digitsOnly
    : digitsOnly.length === 11 && digitsOnly.startsWith("01")
    ? `88${digitsOnly}`
    : digitsOnly;

  const userContext = email ? ` (Account: ${email})` : "";
  const message = `Hello Admin, my DIUSync account${userContext} got restricted due to abnormal activity notice. Please assist me to unrestrict it.`;
  const whatsappUrl = `https://wa.me/${formattedNumber}?text=${encodeURIComponent(
    message
  )}`;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6">
      {/* Dark Blurred Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
        onClick={() => onOpenChange(false)}
      />

      {/* Modal Dialog Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="restricted-title"
        className="relative z-10 w-full max-w-md rounded-3xl border border-red-500/30 bg-[var(--card)] p-6 sm:p-8 text-center shadow-2xl transition-all animate-in zoom-in-95 duration-200 text-[var(--fg)]"
      >
        {/* Top Dismiss Button */}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="absolute right-4 top-4 rounded-full p-2 text-[var(--muted)] hover:bg-[var(--sub)] hover:text-[var(--fg)] transition-colors"
          aria-label="Close dialog"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Warning Icon with Glow */}
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 border border-red-500/25 text-red-500 shadow-[0_0_24px_rgba(239,68,68,0.25)]">
          <ShieldAlert className="h-8 w-8 animate-pulse" />
        </div>

        {/* Title */}
        <h2
          id="restricted-title"
          className="font-display text-2xl font-extrabold tracking-tight text-[var(--fg)] mb-3"
        >
          Account Restricted
        </h2>

        {/* Mandatory verbatim message */}
        <p className="text-[14.5px] leading-relaxed text-[var(--muted)] font-medium px-1 sm:px-2 mb-6">
          We notice a abnormal activities on your account so that your account got
          restricted . Please contact admin to unrestrict it again .
        </p>

        {/* WhatsApp Contact Button */}
        <div className="flex flex-col gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-[15px] h-[52px] px-6 transition-transform active:scale-[0.98] shadow-lg shadow-[#25D366]/25 hover:shadow-[#25D366]/40 cursor-pointer"
          >
            <FaWhatsapp className="h-6 w-6 shrink-0" />
            <span>Contact Admin on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-full rounded-2xl bg-[var(--sub)] hover:bg-[var(--border)] text-[var(--fg)] font-semibold text-sm h-11 transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}

