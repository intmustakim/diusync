"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Moon, Sun, Type, Eye, RotateCcw, Copy, Search, Check, DownloadCloud, Fingerprint, BellRing, Sparkles } from "lucide-react";
import { useTheme } from "next-themes";
import { Switch } from "@/components/ui/switch";
import { usePreferences } from "@/lib/preferences";
import { useLanguage } from "@/lib/i18n/context";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { usePersonalization } from "@/hooks/use-personalization";
import { toast } from "sonner";

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsDrawer({ isOpen, onClose }: SettingsDrawerProps) {
  const { theme, setTheme } = useTheme();
  const { eyeComfort, setEyeComfort, fontScale, setFontScale, minimalMode, setMinimalMode } = usePreferences();
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  
  // UID State
  const [copied, setCopied] = useState(false);
  const [showRestore, setShowRestore] = useState(false);
  const [restoreUid, setRestoreUid] = useState("");
  const [isTelegramLinked, setIsTelegramLinked] = useState(false);
  const { uid, restoreFromCloud, syncToCloud } = usePersonalization();

  useEffect(() => {
    setMounted(true);
    if (localStorage.getItem("diu_routine_telegram_linked") === "true") {
      setIsTelegramLinked(true);
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      syncToCloud();
    }
  }, [theme, mounted]);

  const handleClearData = () => {
    if (confirm("Are you sure you want to clear all local data? You will need to select your department and batch again.")) {
      localStorage.clear();
      window.location.reload();
    }
  };

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100]"
          />
          {/* Centered Modal Wrapper */}
          <div className="fixed inset-0 z-[101] flex items-center justify-center pointer-events-none p-3 sm:p-4">
            {/* Modal Container */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 260 }}
              className="pointer-events-auto flex w-full max-w-[480px] flex-col bg-[var(--card)] border border-[var(--border)] rounded-[24px] shadow-2xl overflow-hidden max-h-[90vh] sm:max-h-[85vh] relative text-[var(--fg)]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border)] bg-[var(--card)] shrink-0">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-[var(--fg)] font-display">
                    {t('settings')}
                  </h2>
                  <p className="text-xs text-[var(--muted)] mt-0.5">Preferences & cloud backup</p>
                </div>
                <button
                  onClick={onClose}
                  className="rounded-full p-2 text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--sub)] transition-colors cursor-pointer"
                  aria-label="Close settings"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Scrollable Body with Clean Flex Gap */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col gap-5">
                
                {/* 1. Account UID Card */}
                <div className="w-full shrink-0 p-5 rounded-[18px] bg-[var(--sub)] border border-[var(--border)] shadow-xs relative overflow-hidden flex flex-col gap-4">
                  <div className="absolute top-0 right-0 p-3 opacity-5 pointer-events-none">
                    <Fingerprint className="w-16 h-16 text-[var(--fg)]" />
                  </div>
                  
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="p-1 rounded-[6px] bg-[var(--card)] border border-[var(--border)] text-[var(--fg)]">
                          <Fingerprint className="w-3.5 h-3.5" />
                        </span>
                        <h3 className="font-bold text-xs uppercase tracking-wider text-[var(--fg)]">Account UID</h3>
                      </div>
                      <p className="font-mono text-xs text-[var(--muted)] tracking-wider select-all font-medium">
                        {uid || 'Generating...'}
                      </p>
                    </div>

                    <div className="flex gap-2 relative z-10 shrink-0">
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-9 w-9 rounded-[10px] border-[var(--border)] bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--sub)] hover:border-[var(--muted)]" 
                        onClick={() => {
                          if (uid) { 
                            navigator.clipboard.writeText(uid); 
                            setCopied(true); 
                            setTimeout(() => setCopied(false), 2000); 
                          }
                        }}
                        title="Copy UID"
                      >
                        {copied ? <Check className="h-4 w-4 text-[var(--ok)]" /> : <Copy className="h-4 w-4" />}
                      </Button>
                      <Button 
                        variant={showRestore ? "default" : "outline"} 
                        size="icon" 
                        className="h-9 w-9 rounded-[10px]" 
                        onClick={() => setShowRestore(!showRestore)}
                        title="Restore UID from another device"
                      >
                        <Search className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {showRestore && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pt-2">
                        <div className="p-4 rounded-[14px] bg-[var(--card)] border border-[var(--border)] flex flex-col gap-3">
                          <p className="text-xs text-[var(--muted)] leading-relaxed">
                            Restore your personalized routine & preferences from another device using its 16-character UID.
                          </p>
                          <div className="flex gap-2 items-center">
                            <Input 
                              placeholder="Paste UID to restore..." 
                              value={restoreUid} 
                              onChange={(e) => setRestoreUid(e.target.value)} 
                              className="h-10 text-xs font-mono bg-[var(--sub)] border-[var(--border)] text-[var(--fg)] rounded-[8px] flex-1"
                            />
                            <Button 
                              size="sm" 
                              style={{ backgroundColor: "var(--fg)", color: "var(--bg)" }}
                              className="h-10 whitespace-nowrap bg-primary text-primary-foreground font-bold text-xs rounded-[8px] px-4 cursor-pointer hover:opacity-90"
                              onClick={async () => {
                                if (!restoreUid || restoreUid.length < 16) return toast.error('Invalid UID');
                                const success = await restoreFromCloud(restoreUid);
                                if (success) {
                                  toast.success('Settings restored successfully!');
                                  setShowRestore(false);
                                  setRestoreUid('');
                                  setTimeout(() => window.location.reload(), 1500);
                                } else {
                                  toast.error('No backup found for this UID');
                                }
                              }}
                            >
                              <DownloadCloud className="h-4 w-4 mr-1.5" /> Restore
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 2. Push Notifications Card */}
                {!isTelegramLinked && (
                  <div className="w-full shrink-0 p-5 rounded-[18px] bg-[var(--sub)] border border-[var(--border)] shadow-xs flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-[var(--card)] border border-[var(--border)] rounded-[12px] text-[var(--fg)]">
                        <BellRing className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xs uppercase tracking-wider text-[var(--fg)]">Push Notifications</h3>
                        <p className="text-xs text-[var(--muted)] mt-0.5">Get timely class & exam reminders via Telegram</p>
                      </div>
                    </div>
                    
                    <a 
                      href="https://t.me/diusync_bot"
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{ backgroundColor: "var(--fg)", color: "var(--bg)" }}
                      onClick={() => {
                        localStorage.setItem("diu_routine_telegram_linked", "true");
                        setIsTelegramLinked(true);
                      }}
                      className="w-full flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-primary text-primary-foreground px-4 text-xs font-bold shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
                    >
                      <span>Connect Telegram Bot</span>
                    </a>
                  </div>
                )}

                {/* 3. Appearance Settings Card */}
                <div className="w-full shrink-0 p-5 rounded-[18px] bg-[var(--sub)] border border-[var(--border)] shadow-xs flex flex-col gap-5">
                  {/* Theme Switcher */}
                  <div>
                    <div className="flex items-center gap-2.5 mb-3.5">
                      <div className="p-2 rounded-[10px] bg-[var(--card)] border border-[var(--border)] text-[var(--fg)]">
                        <Sun className="h-4 w-4 dark:hidden" />
                        <Moon className="h-4 w-4 hidden dark:block" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xs uppercase tracking-wider text-[var(--fg)]">Theme</h3>
                        <p className="text-xs text-[var(--muted)] mt-0.5">Select your visual appearance</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2.5">
                      {(['light', 'dark', 'system'] as const).map((mode) => {
                        const isActive = theme === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setTheme(mode)}
                            style={isActive ? { backgroundColor: "var(--fg)", color: "var(--bg)" } : undefined}
                            className={`w-full py-2.5 rounded-[10px] text-xs font-bold capitalize transition-all border cursor-pointer ${
                              isActive
                                ? "bg-primary text-primary-foreground border-transparent shadow-xs font-extrabold"
                                : "bg-[var(--card)] text-[var(--muted)] border-[var(--border)] hover:bg-[var(--sub)] hover:text-[var(--fg)] hover:border-[var(--muted)]"
                            }`}
                          >
                            {mode}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="h-px bg-[var(--border)]" />

                  {/* Eye Comfort Mode */}
                  <div className="flex items-center justify-between p-3.5 rounded-[12px] bg-[var(--card)] border border-[var(--border)] shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-[8px] bg-[var(--sub)] border border-[var(--border)] text-[var(--fg)]">
                        <Eye className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--fg)]">Eye Comfort</h4>
                        <p className="text-[11px] text-[var(--muted)] mt-0.5">Black & white low-strain mode</p>
                      </div>
                    </div>
                    <Switch 
                      checked={eyeComfort} 
                      onCheckedChange={setEyeComfort}
                    />
                  </div>

                  {/* Minimal Mode */}
                  <div className="flex items-center justify-between p-3.5 rounded-[12px] bg-[var(--card)] border border-[var(--border)] shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-[8px] bg-[var(--sub)] border border-[var(--border)] text-[var(--fg)]">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/></svg>
                      </div>
                      <div>
                        <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--fg)]">{t('minimalMode')}</h4>
                        <p className="text-[11px] text-[var(--muted)] mt-0.5">{t('minimalModeDescription')}</p>
                      </div>
                    </div>
                    <Switch 
                      checked={minimalMode} 
                      onCheckedChange={setMinimalMode}
                    />
                  </div>
                </div>

                {/* 4. Typography Scale Card */}
                <div className="w-full shrink-0 p-5 rounded-[18px] bg-[var(--sub)] border border-[var(--border)] shadow-xs flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-[10px] bg-[var(--card)] border border-[var(--border)] text-[var(--fg)]">
                        <Type className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xs uppercase tracking-wider text-[var(--fg)]">Typography</h3>
                        <p className="text-xs text-[var(--muted)] mt-0.5">Adjust text size globally</p>
                      </div>
                    </div>
                    <div className="px-3 py-1 bg-[var(--card)] border border-[var(--border)] text-[var(--fg)] rounded-[8px] text-xs font-bold">
                      {fontScale}%
                    </div>
                  </div>

                  <div className="pt-2 px-1 relative">
                    <Slider 
                      defaultValue={[fontScale]} 
                      max={100} 
                      min={1} 
                      step={1}
                      onValueChange={(vals) => setFontScale(vals[0])}
                      className="py-3 cursor-pointer [&_[role=slider]]:bg-[var(--fg)] [&_[role=slider]]:border-[var(--fg)] [&_[role=slider]]:h-4.5 [&_[role=slider]]:w-4.5 [&_[role=track]]:bg-[var(--border)] [&_[role=track]]:h-2 [&_[data-orientation=horizontal]_>_span_>_span]:bg-[var(--fg)]"
                    />
                    
                    {/* Tick marks */}
                    <div className="flex justify-between mt-1 px-[2px]">
                      {[1, 25, 50, 75, 100].map(tick => (
                        <div key={tick} className="flex flex-col items-center">
                          <div className="h-1.5 w-[1px] bg-[var(--border)] mb-0.5"></div>
                          <span className="text-[9px] text-[var(--muted)] font-semibold">{tick}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5. Clear Local Data */}
                <div className="w-full shrink-0 p-4.5 rounded-[18px] bg-red-500/5 border border-red-500/20 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-[10px] bg-red-500/10 text-red-500 border border-red-500/20">
                      <RotateCcw className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg)]">Clear Local Data</h3>
                      <p className="text-[11px] text-[var(--muted)] mt-0.5">Reset all settings & saved routines</p>
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleClearData}
                    className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border-red-500/30 font-bold text-xs h-9 px-4 rounded-[8px] cursor-pointer"
                  >
                    Clear
                  </Button>
                </div>

              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
