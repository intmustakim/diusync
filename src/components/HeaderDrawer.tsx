import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Bell, Settings, Info, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useBroadcasts } from "@/lib/db";
import { ThemeToggle } from "./theme-toggle";

export type DrawerTab = "notifications" | "settings";

interface HeaderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: DrawerTab;
  setActiveTab: (tab: DrawerTab) => void;
}

export function HeaderDrawer({ isOpen, onClose, activeTab, setActiveTab }: HeaderDrawerProps) {
  const { broadcasts, loading } = useBroadcasts();
  const activeBroadcasts = broadcasts.filter(b => b.active);

  // Prevent background scrolling when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          {/* Drawer */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-x-0 bottom-0 z-50 mt-24 flex h-[85vh] flex-col rounded-t-[32px] bg-background border-t border-border/50 shadow-2xl sm:h-[80vh]"
          >
            {/* Handle */}
            <div className="flex w-full items-center justify-center pt-4 pb-2">
              <div className="h-1.5 w-12 rounded-full bg-border/80" />
            </div>

            {/* Header / Tabs */}
            <div className="flex items-center justify-between px-6 pb-4 pt-2">
              <div className="flex gap-4 border-b border-border/40 pb-1">
                <button
                  onClick={() => setActiveTab("notifications")}
                  className={`flex items-center gap-2 pb-2 text-lg font-bold transition-colors relative ${
                    activeTab === "notifications" ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"
                  }`}
                >
                  <Bell className="h-5 w-5" />
                  Notifications
                  {activeBroadcasts.length > 0 && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 text-[11px] text-white">
                      {activeBroadcasts.length}
                    </span>
                  )}
                  {activeTab === "notifications" && (
                    <motion.div layoutId="drawer-tab-indicator" className="absolute -bottom-[5px] left-0 right-0 h-0.5 bg-foreground" />
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("settings")}
                  className={`flex items-center gap-2 pb-2 text-lg font-bold transition-colors relative ${
                    activeTab === "settings" ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"
                  }`}
                >
                  <Settings className="h-5 w-5" />
                  Settings
                  {activeTab === "settings" && (
                    <motion.div layoutId="drawer-tab-indicator" className="absolute -bottom-[5px] left-0 right-0 h-0.5 bg-foreground" />
                  )}
                </button>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <AnimatePresence mode="wait">
                {activeTab === "notifications" ? (
                  <motion.div
                    key="notifications"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="flex flex-col gap-4"
                  >
                    {loading ? (
                      <div className="flex h-32 items-center justify-center text-muted-foreground">
                        Loading notifications...
                      </div>
                    ) : activeBroadcasts.length === 0 ? (
                      <div className="flex h-48 flex-col items-center justify-center text-center text-muted-foreground">
                        <Bell className="mb-4 h-12 w-12 opacity-20" />
                        <p>No new notifications right now.</p>
                        <p className="text-sm opacity-60">We'll let you know when there's an update.</p>
                      </div>
                    ) : (
                      activeBroadcasts.map((b) => (
                        <div key={b.id} className="flex gap-4 rounded-2xl border border-border/50 bg-muted/30 p-5">
                          <div className={`mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${
                            b.type === 'info' ? 'bg-blue-500/10 text-blue-500' :
                            b.type === 'warning' ? 'bg-amber-500/10 text-amber-500' :
                            'bg-emerald-500/10 text-emerald-500'
                          }`}>
                            {b.type === 'info' ? <Info className="h-5 w-5" /> :
                             b.type === 'warning' ? <AlertTriangle className="h-5 w-5" /> :
                             <CheckCircle2 className="h-5 w-5" />}
                          </div>
                          <div>
                            <h4 className="font-bold text-foreground">{b.title}</h4>
                            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{b.message}</p>
                            <div className="mt-2 text-xs font-medium text-muted-foreground/60">
                              {new Date(b.createdAt).toLocaleString(undefined, {
                                month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
                              })}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="settings"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="flex flex-col gap-6"
                  >
                    {/* Placeholder Settings Options */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Appearance</h3>
                      <div className="flex items-center justify-between rounded-2xl border border-border/50 bg-muted/30 p-4">
                        <div>
                          <p className="font-semibold text-foreground">Theme</p>
                          <p className="text-sm text-muted-foreground">Toggle light or dark mode</p>
                        </div>
                        <ThemeToggle />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Data Management</h3>
                      <div className="flex items-center justify-between rounded-2xl border border-border/50 bg-muted/30 p-4">
                        <div>
                          <p className="font-semibold text-foreground">Clear Local Data</p>
                          <p className="text-sm text-muted-foreground">Remove saved routines and preferences</p>
                        </div>
                        <button
                          onClick={() => {
                            if (confirm("Are you sure you want to clear your local data?")) {
                              localStorage.clear();
                              window.location.reload();
                            }
                          }}
                          className="rounded-xl bg-destructive/10 px-4 py-2 text-sm font-bold text-destructive hover:bg-destructive/20"
                        >
                          Clear Data
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
