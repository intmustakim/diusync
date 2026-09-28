"use client";

import { useEffect, useState } from "react";
import { getToken, onMessage, getMessaging } from "firebase/messaging";
import { getFirebaseApp } from "@/lib/firebase";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { triggerLocalNotification } from "@/lib/notifications";

export function NotificationManager() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
  }, []);

  // Set up Firebase Cloud Messaging (For Admin Updates / Routine Updates)
  useEffect(() => {
    if (permission === "granted" && typeof window !== "undefined") {
      try {
        const app = getFirebaseApp();
        const messaging = getMessaging(app);

        getToken(messaging, {
          vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
        }).then(async (token) => {
          if (token) {
            console.log("FCM Token retrieved. Subscribing to topic...");
            try {
              const res = await fetch("/api/fcm/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token }),
              });

              if (!res.ok) {
                const text = await res.text();
                try {
                  const data = JSON.parse(text);
                  console.error("Subscription failed:", data.error);
                  toast.error("Failed to subscribe: " + data.error);
                } catch {
                  console.error("Subscription failed with text:", text);
                  toast.error("Failed to subscribe to notifications.");
                }
              } else {
                console.log("Successfully subscribed to notifications");
              }
            } catch (error) {
              console.error("Fetch error:", error);
              toast.error("Failed to send subscription request.");
            }
          } else {
            console.warn("No registration token available. Request permission to generate one.");
          }
        }).catch((err) => {
          console.error("FCM Token error:", err);
          toast.error("FCM Token Error: " + err.message);
        });
        
        onMessage(messaging, (payload) => {
          console.log("Message received. ", payload);
          toast(payload.notification?.title || "New Update", {
            description: payload.notification?.body,
            duration: 10000,
          });
          
          if (payload.notification) {
            triggerLocalNotification(payload.notification.title || "New Update", {
              body: payload.notification.body,
              data: payload.data
            });
          }
        });
      } catch (error: any) {
        console.error("FCM Error:", error);
        toast.error("Push Init Error: " + error.message);
      }
    }
  }, [permission]);

  const requestPermission = async () => {
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm === "granted") {
        toast.success("Notifications enabled successfully!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (permission === "default") {
    return (
      <div className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 bg-card border border-border shadow-2xl p-4 rounded-2xl flex flex-col gap-3">
        <div>
          <h3 className="font-bold">Enable Notifications</h3>
          <p className="text-sm text-muted-foreground">Receive important university notices and routine updates.</p>
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={() => setPermission("denied")}>Not Now</Button>
          <Button variant="default" size="sm" onClick={requestPermission}>Enable</Button>
        </div>
      </div>
    );
  }

  return null;
}
