"use client";

import { useEffect, useState, useCallback } from "react";
import { getToken, onMessage, getMessaging } from "firebase/messaging";
import { getFirebaseApp } from "@/lib/firebase";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { triggerLocalNotification } from "@/lib/notifications";
import { usePersonalization } from "@/hooks/use-personalization";

export function NotificationManager() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [showPrompt, setShowPrompt] = useState(false);
  const { savedRoutine } = usePersonalization();
  
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/firebase-messaging-sw.js", { scope: "/" })
        .catch(() => {});
    }
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
      
      if (Notification.permission === "default") {
        const lastDismissed = localStorage.getItem("notification_prompt_dismissed");
        // Show prompt if never dismissed, or if dismissed more than 3 days ago, or if forced via query
        const forceShow = window.location.search.includes("notifications=1");
        if (forceShow || !lastDismissed || Date.now() - parseInt(lastDismissed) > 3 * 24 * 60 * 60 * 1000) {
          setShowPrompt(true);
        }
      }
    }
  }, []);

  const initFCM = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    if (!("serviceWorker" in navigator)) {
      console.warn("FCM: Service Workers are not supported in this browser.");
      return;
    }

    try {
      const app = getFirebaseApp();
      const messaging = getMessaging(app);

      const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
      if (!vapidKey) {
        console.warn("FCM: NEXT_PUBLIC_FIREBASE_VAPID_KEY is not set. Push notification subscription skipped.");
        return;
      }

      // 0. Unregister any legacy firebase-messaging-sw.js stuck on root scope '/'
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) {
          const scriptUrl = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || "";
          if (reg.scope === `${window.location.origin}/` && scriptUrl.includes("firebase-messaging-sw.js")) {
            await reg.unregister();
          }
        }
      } catch {
        // Ignore cleanup errors
      }

      // 1. Register FCM service worker on its dedicated push scope so it never collides with PWA sw.js at '/'
      const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
        scope: "/firebase-cloud-messaging-push-scope",
      });

      // 2. Request FCM Token with active service worker registration
      const token = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration: registration,
      });

      if (token) {

        const topics = ["all_users"];
        if (savedRoutine?.department) {
          topics.push(`dept_${savedRoutine.department.toLowerCase().replace(/[^a-z0-9_]/g, "")}`);
        }
        if (savedRoutine?.batch) {
          topics.push(`batch_${savedRoutine.batch.toLowerCase().replace(/[^a-z0-9_]/g, "")}`);
        }

        try {
          const res = await fetch("/api/fcm/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, topics }),
          });

          if (!res.ok) {
            const text = await res.text();
            console.warn("FCM subscription notice:", text);
          }
        } catch (error) {
          console.warn("FCM register fetch error:", error);
        }
      } else {
        console.warn("FCM: No registration token available.");
      }

      // 3. Listen for foreground notifications
      return onMessage(messaging, (payload) => {

        // Set App Badge if supported
        if ("setAppBadge" in navigator && typeof navigator.setAppBadge === "function") {
          navigator.setAppBadge(1).catch(console.error);
        }

        const title = payload.notification?.title || payload.data?.title || "New Update";
        const body = payload.notification?.body || payload.data?.body || payload.data?.description || "You have a new university notice.";
        const link = payload.data?.link || payload.data?.url || payload.fcmOptions?.link;

        toast(title, {
          description: body,
          duration: 10000,
          action: link
            ? {
                label: "View",
                onClick: () => window.open(link, "_blank"),
              }
            : undefined,
        });

        triggerLocalNotification(title, {
          body,
          data: payload.data,
          icon: "/icon-192x192.png",
          badge: "/icon-192x192.png",
        });
      });
    } catch (err: any) {
      console.warn("FCM Token subscription error (check if VAPID key matches current project):", err.message || err);
    }
  }, [savedRoutine?.department, savedRoutine?.batch]);

  // Set up Firebase Cloud Messaging
  useEffect(() => {
    let unsubscribeMessage: (() => void) | undefined;
    let isMounted = true;

    if (permission === "granted") {
      initFCM().then((unsub) => {
        if (isMounted) unsubscribeMessage = unsub;
      });
    }

    return () => {
      isMounted = false;
      if (unsubscribeMessage) unsubscribeMessage();
    };
  }, [permission, initFCM]);

  // Clear App Badge when app is focused/opened
  useEffect(() => {
    const handleFocus = () => {
      if ('clearAppBadge' in navigator && typeof navigator.clearAppBadge === 'function') {
        navigator.clearAppBadge().catch(console.error);
      }
    };
    
    window.addEventListener('focus', handleFocus);
    handleFocus(); // call on mount
    
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  const requestPermission = async () => {
    try {
      if (!("Notification" in window)) {
        toast.error("This browser does not support notifications.");
        return;
      }
      const perm = await Notification.requestPermission();
      setPermission(perm);
      setShowPrompt(false);
      if (perm === "granted") {
        toast.success("Notifications enabled successfully!");
        triggerLocalNotification("DIUSync Notifications Active", {
          body: "You will receive real-time class routine and university alerts.",
          icon: "/icon-192x192.png",
          badge: "/icon-192x192.png",
        });
      } else if (perm === "denied") {
        toast.error("Notifications are blocked in your browser. Please allow them from the address bar icon.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const dismissPrompt = () => {
    localStorage.setItem("notification_prompt_dismissed", Date.now().toString());
    setShowPrompt(false);
  };

  if (showPrompt && permission === "default") {
    return (
      <div className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 bg-card border border-border shadow-2xl p-4 rounded-2xl flex flex-col gap-3 text-foreground animate-in fade-in slide-in-from-bottom-4">
        <div>
          <h3 className="font-bold text-foreground flex items-center gap-2">
            🔔 Enable Push Notifications
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Get instant alerts when class routines change or new university announcements are published.
          </p>
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={dismissPrompt} className="text-foreground hover:bg-muted">Not Now</Button>
          <Button variant="default" size="sm" onClick={requestPermission} className="bg-primary text-primary-foreground hover:opacity-90 font-semibold">Enable</Button>
        </div>
      </div>
    );
  }

  return null;
}
