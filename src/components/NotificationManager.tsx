"use client";

import { useEffect, useState } from "react";
import { getToken, onMessage, getMessaging } from "firebase/messaging";
import { getFirebaseApp } from "@/lib/firebase";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { triggerLocalNotification } from "@/lib/notifications";
import { usePersonalization } from "@/hooks/use-personalization";

export function NotificationManager() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [showPrompt, setShowPrompt] = useState(false);
  
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
      
      if (Notification.permission === "default") {
        const lastDismissed = localStorage.getItem("notification_prompt_dismissed");
        // Show prompt if never dismissed, or if dismissed more than 7 days ago
        if (!lastDismissed || Date.now() - parseInt(lastDismissed) > 7 * 24 * 60 * 60 * 1000) {
          setShowPrompt(true);
        }
      }
    }
  }, []);

  const { savedRoutine } = usePersonalization();

  // Set up Firebase Cloud Messaging (For Admin Updates / Routine Updates)
  useEffect(() => {
    let unsubscribeMessage: (() => void) | undefined;

    if (permission === "granted" && typeof window !== "undefined") {
      try {
        const app = getFirebaseApp();
        const messaging = getMessaging(app);

        const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
        if (!vapidKey) {
          console.warn("FCM: NEXT_PUBLIC_FIREBASE_VAPID_KEY is not set. Push notification subscription skipped.");
          return;
        }

        getToken(messaging, {
          vapidKey,
        }).then(async (token) => {
          if (token) {
            console.log("FCM Token retrieved. Subscribing to topics...");
            
            const topics = ['all_users'];
            if (savedRoutine?.department) {
              topics.push(`dept_${savedRoutine.department.toLowerCase().replace(/[^a-z0-9_]/g, '')}`);
            }
            if (savedRoutine?.batch) {
              topics.push(`batch_${savedRoutine.batch.toLowerCase().replace(/[^a-z0-9_]/g, '')}`);
            }

            try {
              const res = await fetch("/api/fcm/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, topics }),
              });

              if (!res.ok) {
                const text = await res.text();
                try {
                  const data = JSON.parse(text);
                  console.warn("FCM subscription notice:", data.error);
                } catch {
                  console.warn("FCM subscription notice:", text);
                }
              } else {
                console.log(`Successfully subscribed to topics: ${topics.join(', ')}`);
              }
            } catch (error) {
              console.warn("FCM fetch error:", error);
            }
          } else {
            console.warn("No registration token available. Request permission to generate one.");
          }
        }).catch((err) => {
          console.warn("FCM Token subscription error (check if VAPID key matches current project):", err.message || err);
        });
        
        unsubscribeMessage = onMessage(messaging, (payload) => {
          console.log("Message received. ", payload);
          
          // Set App Badge if supported
          if ('setAppBadge' in navigator && typeof navigator.setAppBadge === 'function') {
            navigator.setAppBadge(1).catch(console.error);
          }
          
          toast(payload.notification?.title || "New Update", {
            description: payload.notification?.body,
            duration: 10000,
            action: payload.data?.link ? {
              label: "View",
              onClick: () => window.open(payload.data?.link, "_blank"),
            } : undefined,
          });
          
          if (payload.notification) {
            triggerLocalNotification(payload.notification.title || "New Update", {
              body: payload.notification.body,
              data: payload.data,
              icon: '/icon-192x192.png',
              badge: '/icon-192x192.png'
            });
          }
        });
      } catch (error: any) {
        console.error("FCM Error:", error);
      }
    }

    return () => {
      if (unsubscribeMessage) {
        unsubscribeMessage();
      }
    };
  }, [permission, savedRoutine?.department, savedRoutine?.batch]);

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
      const perm = await Notification.requestPermission();
      setPermission(perm);
      setShowPrompt(false);
      if (perm === "granted") {
        toast.success("Notifications enabled successfully!");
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
      <div className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 bg-card border border-border shadow-2xl p-4 rounded-2xl flex flex-col gap-3">
        <div>
          <h3 className="font-bold">Enable Notifications</h3>
          <p className="text-sm text-muted-foreground">Receive important university notices and routine updates.</p>
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={dismissPrompt}>Not Now</Button>
          <Button variant="default" size="sm" onClick={requestPermission}>Enable</Button>
        </div>
      </div>
    );
  }

  return null;
}
