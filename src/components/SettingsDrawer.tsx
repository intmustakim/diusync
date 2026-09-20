"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Moon, Sun, Type, Eye, RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import { Switch } from "@/components/ui/switch";
import { usePreferences } from "@/lib/preferences";
import { useLanguage } from "@/lib/i18n/context";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsDrawer({ isOpen, onClose }: SettingsDrawerProps) {
  const { theme, setTheme } = useTheme();
  const { eyeComfort, setEyeComfort, fontScale, setFontScale, minimalMode, setMinimalMode } = usePreferences();
  const { language, setLanguage, t } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

              {/* Language Settings */}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border/40 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-pink-500/10 text-pink-500 font-bold">
                      অ/A
                    </div>
                    <div>
                      <h3 className="font-semibold leading-none mb-1">{t('language')}</h3>
                      <p className="text-xs text-muted-foreground">{t('languageDescription')}</p>
                    </div>
                  </div>
                  <div className="flex bg-muted rounded-full p-1 border border-border/50">
                    <button
                      onClick={() => setLanguage('en')}
                      className={`px-3 py-1 text-xs font-medium rounded-full transition-all ${
                        language === 'en' 
                          ? 'bg-background text-foreground shadow-sm' 
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      ENG
                    </button>
                    <button
                      onClick={() => setLanguage('bn')}
                      className={`px-3 py-1 text-xs font-medium rounded-full transition-all ${
                        language === 'bn' 
                          ? 'bg-background text-foreground shadow-sm' 
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      BN
                    </button>
                  </div>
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
