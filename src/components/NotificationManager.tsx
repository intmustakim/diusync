"use client";

import { useEffect, useState } from "react";
import { getToken, onMessage, getMessaging } from "firebase/messaging";
import { getFirebaseApp } from "@/lib/firebase";
import { toast } from "sonner";
import { usePersonalization } from "@/hooks/use-personalization";
import { Button } from "@/components/ui/button";
import { useClasses, useLiveRoutine, useDepartments } from "@/lib/db";
import { findDepartment } from "@/lib/departments";

export function NotificationManager() {
  const { savedRoutine } = usePersonalization();
  const [permission, setPermission] = useState<NotificationPermission>("default");
  
  const { departments } = useDepartments();
  const department = savedRoutine ? findDepartment(departments, savedRoutine.department) : null;
  const { versionId } = useLiveRoutine(department?.id || null);
  const { classes: studentClasses } = useClasses(versionId, savedRoutine?.batch || null, savedRoutine?.section || null);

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
              const res = await fetch("/api/subscribe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, savedRoutine }),
              });
              if (res.ok) {
                console.log("Subscribed to broadcasts");
              } else {
                let errorMessage = "Unknown error";
                try {
                  const data = await res.json();
                  errorMessage = data.error || errorMessage;
                } catch (parseError) {
                  // Fallback if the response is not valid JSON
                  errorMessage = res.statusText || "Server returned non-JSON response";
                }
                console.error("Subscription failed:", errorMessage);
                toast.error("Failed to subscribe to notifications: " + errorMessage);
              }
            } catch (e) {
              console.error("Failed to subscribe:", e);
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
        });
      } catch (error: any) {
        console.error("FCM Error:", error);
        toast.error("Push Init Error: " + error.message);
      }
    }
  }, [permission]);

  // Local Class Reminder System (Checks every minute)
  useEffect(() => {
    if (permission !== "granted" || !savedRoutine || !studentClasses.length) return;

    const checkClasses = () => {
      const now = new Date();
      const currentDay = now.toLocaleDateString("en-US", { weekday: "long" });
      const todaysClasses = studentClasses.filter(cls => cls.day === currentDay);

      todaysClasses.forEach((cls) => {
        // Parse class time (e.g. "08:30 AM")
        const timeMatch = cls.startTime.match(/(\d+):(\d+)\s+(AM|PM)/);
        if (!timeMatch) return;

        let hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);
        const period = timeMatch[3];

        if (period === "PM" && hours !== 12) hours += 12;
        if (period === "AM" && hours === 12) hours = 0;

        const classTime = new Date();
        classTime.setHours(hours, minutes, 0, 0);

        const diffMinutes = (classTime.getTime() - now.getTime()) / (1000 * 60);

        // If class is exactly 15 minutes away
        if (diffMinutes > 14 && diffMinutes <= 15) {
          const notificationKey = `notified_${cls.courseCode}_${currentDay}`;
          if (!sessionStorage.getItem(notificationKey)) {
            const classDetails = `${cls.courseName} (${cls.courseCode})\nRoom: ${cls.room}\nTeacher: ${cls.teacher}\nTime: ${cls.startTime} - ${cls.endTime}`;
            new Notification(`Class in 15 mins!`, {
              body: classDetails,
              icon: "/favicon.ico",
            });
            toast(`Upcoming Class`, {
              description: `${cls.courseName} in 15 minutes at ${cls.room}`,
            });
            sessionStorage.setItem(notificationKey, "true");
          }
        }
      });
    };

    // Check immediately and then every minute
    checkClasses();
    const interval = setInterval(checkClasses, 60 * 1000);
    return () => clearInterval(interval);
  }, [permission, savedRoutine, studentClasses]);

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
          <p className="text-sm text-muted-foreground">Get reminded 15 mins before your classes and receive routine updates.</p>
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
