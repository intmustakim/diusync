"use client";

import { useEffect, useState } from "react";
import { Hammer } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface MaintenanceOverlayProps {
  enabled: boolean;
  title: string;
  message: string;
  timerEndsAt?: number | null;
  children: React.ReactNode;
}

export function MaintenanceOverlay({
  enabled,
  title,
  message,
  timerEndsAt,
  children,
}: MaintenanceOverlayProps) {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!enabled || !timerEndsAt) {
      setTimeLeft(null);
      return;
    }

    const calculateTimeLeft = () => {
      const difference = timerEndsAt - Date.now();
      return difference > 0 ? difference : 0;
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [enabled, timerEndsAt]);

  // If timer is 0, auto-disable maintenance mode locally
  const isMaintenanceActive = enabled && (timerEndsAt ? (timeLeft !== null && timeLeft > 0) : true);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const days = Math.floor(totalSeconds / (3600 * 24));
    const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0 || days > 0) parts.push(`${hours.toString().padStart(2, '0')}h`);
    parts.push(`${minutes.toString().padStart(2, '0')}m`);
    parts.push(`${seconds.toString().padStart(2, '0')}s`);

    return parts.join(' : ');
  };

  return (
    <div className="relative z-30 w-full">
      {/* Background Content (Disabled if maintenance is active) */}
      <div
        className={`relative z-30 w-full transition-all duration-500 ${
          isMaintenanceActive && isClient ? "pointer-events-none blur-sm opacity-50 grayscale-[50%]" : ""
        }`}
      >
        {children}
      </div>

      {/* Maintenance Overlay */}
      <AnimatePresence>
        {isMaintenanceActive && isClient && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.4, type: "spring", bounce: 0.4 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4"
          >
            <div className="flex max-w-md flex-col items-center justify-center rounded-3xl border border-primary/20 bg-background/90 p-8 text-center shadow-2xl backdrop-blur-xl">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary ring-8 ring-primary/5">
                <Hammer className="h-8 w-8" />
              </div>
              <h2 className="text-2xl font-black tracking-tight text-foreground">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{message}</p>
              
              {timeLeft !== null && timeLeft > 0 && (
                <div className="mt-6 flex flex-col items-center rounded-2xl bg-secondary/50 px-6 py-4 border border-border/50">
                  <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    Estimated Time Left
                  </span>
                  <div className="mt-1 font-mono text-3xl font-black tracking-tight text-primary tabular-nums drop-shadow-sm">
                    {formatTime(timeLeft)}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
