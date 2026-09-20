import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Bell, Info, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useBroadcasts } from "@/lib/db";

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationsDrawer({ isOpen, onClose }: NotificationsDrawerProps) {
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
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
          />

          {/* Responsive Wrapper */}
          <div className="fixed inset-0 z-[101] flex items-end justify-center md:items-center pointer-events-none">
            {/* Drawer / Modal */}
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="pointer-events-auto flex w-full md:max-w-md flex-col bg-background border-t md:border border-border/50 rounded-t-[32px] md:rounded-[32px] shadow-2xl max-h-[85vh] md:max-h-[80vh] overflow-hidden"
            >
              {/* Handle (Mobile Only) */}
              <div className="flex w-full items-center justify-center pt-4 pb-2 md:hidden">
                <div className="h-1.5 w-12 rounded-full bg-border/80" />
              </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-4 pt-2 border-b border-border/40">
              <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight">
                <Bell className="h-5 w-5" />
                Notifications
                {activeBroadcasts.length > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 text-[11px] text-white">
                    {activeBroadcasts.length}
                  </span>
                )}
              </h2>
              <div className="flex items-center">
                <button
                  onClick={onClose}
                  className="hidden md:flex rounded-full p-2 bg-muted/50 hover:bg-muted text-muted-foreground transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
                <button
                  onClick={onClose}
                  className="md:hidden rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="flex flex-col gap-4">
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
              </div>
            </div>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
