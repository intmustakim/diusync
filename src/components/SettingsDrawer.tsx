"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Moon, Sun, Type, Eye, RotateCcw, Copy, Search, Check, DownloadCloud, Fingerprint, BellRing } from "lucide-react";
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
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[100]"
          />
          {/* Responsive Wrapper */}
          <div className="fixed inset-0 z-[101] flex items-end justify-center md:items-center pointer-events-none">
            {/* Drawer / Modal */}
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="pointer-events-auto flex w-full md:max-w-md flex-col bg-background border-t md:border border-border/50 rounded-t-3xl md:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] md:max-h-[85vh] relative"
            >
              {/* Handle (Mobile Only) */}
              <div className="flex justify-center pt-3 pb-1 md:hidden">
                <div className="h-1.5 w-12 rounded-full bg-muted-foreground/20" />
              </div>

            <div className="flex items-center justify-between px-6 py-4 border-b border-border/10">
              <h2 className="text-xl font-bold tracking-tight">{t('settings')}</h2>
              <div className="flex items-center">
                <button
                  onClick={onClose}
                  className="hidden md:flex rounded-full p-2 bg-muted/50 hover:bg-muted text-muted-foreground transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
                <button
                  onClick={onClose}
                  className="md:hidden rounded-full p-2 bg-muted/50 hover:bg-muted text-muted-foreground transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* UID Settings */}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border/40 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                    <Fingerprint className="w-16 h-16" />
                  </div>
                  <div>
                    <h3 className="font-semibold leading-none mb-1 text-sm">Account UID</h3>
                    <p className="font-mono text-xs text-muted-foreground mt-1 tracking-widest">{uid || 'Generating...'}</p>
                  </div>
                  <div className="flex gap-2 relative z-10">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => {
                      if(uid) { navigator.clipboard.writeText(uid); setCopied(true); setTimeout(() => setCopied(false), 2000); }
                    }}>
                      {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                    <Button variant={showRestore ? "default" : "outline"} size="icon" className="h-8 w-8" onClick={() => setShowRestore(!showRestore)}>
                      <Search className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <AnimatePresence>
                  {showRestore && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="p-4 rounded-2xl bg-muted/30 border border-border/40 flex flex-col gap-3">
                        <p className="text-xs text-muted-foreground">Restore your personalized settings from another device.</p>
                        <div className="flex gap-2">
                          <Input 
                            placeholder="Paste UID to restore..." 
                            value={restoreUid} 
                            onChange={(e) => setRestoreUid(e.target.value)} 
                            className="h-9 text-xs font-mono"
                          />
                          <Button 
                            size="sm" 
                            className="h-9 whitespace-nowrap"
                            onClick={async () => {
                              if (!restoreUid || restoreUid.length < 16) return toast.error('Invalid UID');
                              const success = await restoreFromCloud(restoreUid);
                              if (success) {
                                toast.success('Settings restored successfully!');
                                setShowRestore(false);
                                setRestoreUid('');
                                setTimeout(() => window.location.reload(), 1500); // Reload to apply all settings
                              } else {
                                toast.error('No backup found for this UID');
                              }
                            }}
                          >
                            <DownloadCloud className="h-4 w-4 mr-2" /> Restore
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Push Notifications */}
              {!isTelegramLinked && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-card border border-[#0088cc]/30 shadow-sm relative overflow-hidden group">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-[#0088cc]/10 rounded-xl text-[#0088cc]">
                        <BellRing className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold leading-none mb-1">Push Notifications</h3>
                        <p className="text-xs text-muted-foreground">Get class reminders via Telegram</p>
                      </div>
                    </div>
                    
                    <a 
                      href="https://t.me/diusync_bot"
                      target="_blank" 
                      rel="noopener noreferrer"
                      onClick={() => {
                        localStorage.setItem("diu_routine_telegram_linked", "true");
                        setIsTelegramLinked(true);
                      }}
                      className="w-full flex h-9 items-center justify-center whitespace-nowrap rounded-md bg-[#0088cc] px-3 text-sm font-medium text-white shadow transition-colors hover:bg-[#0088cc]/90"
                    >
                      Connect Telegram Bot
                    </a>
                  </div>
                </div>
              )}

              {/* Theme Settings */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                    <Sun className="h-5 w-5 dark:hidden" />
                    <Moon className="h-5 w-5 hidden dark:block" />
                  </div>
                  <div>
                    <h3 className="font-semibold leading-none mb-1">Theme</h3>
                    <p className="text-xs text-muted-foreground">Adjust your visual experience</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  <Button 
                    variant={theme === 'light' ? 'default' : 'outline'} 
                    className="w-full text-xs h-9"
                    onClick={() => setTheme('light')}
                  >
                    Light
                  </Button>
                  <Button 
                    variant={theme === 'dark' ? 'default' : 'outline'} 
                    className="w-full text-xs h-9"
                    onClick={() => setTheme('dark')}
                  >
                    Dark
                  </Button>
                  <Button 
                    variant={theme === 'system' ? 'default' : 'outline'} 
                    className="w-full text-xs h-9"
                    onClick={() => setTheme('system')}
                  >
                    System
                  </Button>
                </div>
              </div>

              {/* Eye Comfort Mode */}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border/40 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-green-500/10 text-green-500">
                      <Eye className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold leading-none mb-1">Eye Comfort</h3>
                      <p className="text-xs text-muted-foreground">Black and white mode</p>
                    </div>
                  </div>
                  <Switch 
                    checked={eyeComfort} 
                    onCheckedChange={setEyeComfort}
                  />
                </div>
              </div>

              {/* Minimal Mode */}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border/40 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-500">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/></svg>
                    </div>
                    <div>
                      <h3 className="font-semibold leading-none mb-1">{t('minimalMode')}</h3>
                      <p className="text-xs text-muted-foreground">{t('minimalModeDescription')}</p>
                    </div>
                  </div>
                  <Switch 
                    checked={minimalMode} 
                    onCheckedChange={setMinimalMode}
                  />
                </div>
              </div>



              {/* Font Size Settings */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500">
                    <Type className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold leading-none mb-1">Typography</h3>
                    <p className="text-xs text-muted-foreground">Adjust text size globally</p>
                  </div>
                </div>

                <div className="p-6 rounded-2xl bg-slate-100 dark:bg-[#141620] border border-border/10 shadow-inner">
                  <div className="flex justify-between items-center mb-6">
                    <Label className="text-xs font-bold tracking-wider text-slate-500 dark:text-muted-foreground uppercase">Font Size</Label>
                    <div className="px-3 py-1 bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-lg text-sm font-semibold">
                      {fontScale}%
                    </div>
                  </div>
                  
                  <div className="px-1 relative">
                    <Slider 
                      defaultValue={[fontScale]} 
                      max={100} 
                      min={1} 
                      step={1}
                      onValueChange={(vals) => setFontScale(vals[0])}
                      className="py-4 cursor-pointer [&_[role=slider]]:bg-indigo-500 [&_[role=slider]]:border-indigo-500 [&_[role=slider]]:h-5 [&_[role=slider]]:w-5 [&_[role=slider]]:shadow-[0_0_10px_rgba(99,102,241,0.5)] [&_[role=track]]:bg-slate-300 dark:[&_[role=track]]:bg-slate-800 [&_[role=track]]:h-2 [&_[data-orientation=horizontal]_>_span_>_span]:bg-indigo-500"
                    />
                    
                    {/* Tick marks */}
                    <div className="flex justify-between mt-2 px-[4px]">
                      {[1, 25, 50, 75, 100].map(tick => (
                        <div key={tick} className="flex flex-col items-center">
                          <div className="h-2 w-[1px] bg-slate-300 dark:bg-slate-600 mb-1"></div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{tick}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Clear Data */}
              <div className="space-y-4 pt-4 border-t border-border/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-red-500/10 text-red-500">
                      <RotateCcw className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold leading-none mb-1">Clear Local Data</h3>
                      <p className="text-xs text-muted-foreground">Reset all settings & saved items</p>
                    </div>
                  </div>
                  <Button variant="destructive" size="sm" onClick={handleClearData}>
                    Clear
                  </Button>
                </div>
              </div>

            </div>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
