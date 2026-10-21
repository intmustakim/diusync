"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  ref,
  get,
  onValue,
  push,
  set,
  remove,
  query,
  orderByChild,
  limitToLast,
  update,
  onDisconnect,
} from "firebase/database";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import {
  CommunityTopic,
  CommunityMessage,
  CommunityRestriction,
  CommunityPoll,
  CommunityBloodRequest,
  MatchedDonor,
  DEFAULT_TOPICS,
  isDiuEmail,
  isFacultyEmail,
  getUserAvatarUrl,
} from "@/lib/community-types";
import { inspectMessageContent } from "@/lib/community-moderation";
import { soundEngine } from "@/lib/community-sounds";
import { toast } from "sonner";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";

export function useCommunity(activeTopicId?: string | null) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [restriction, setRestriction] = useState<CommunityRestriction | null>(null);
  const [topics, setTopics] = useState<CommunityTopic[]>(DEFAULT_TOPICS);
  const [topicsLoading, setTopicsLoading] = useState(true);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [memberCount, setMemberCount] = useState<number>(3);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [topicOnlineCount, setTopicOnlineCount] = useState<number>(1);
  const [mutedTopicIds, setMutedTopicIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("diusync_muted_topics");
        return saved ? JSON.parse(saved) : [];
      } catch {
        return [];
      }
    }
    return [];
  });
  const isInitialLoadRef = useRef(true);

  // 1. Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (currentUser && currentUser.email) {
        // Verify if user is an admin in database
        let userIsAdmin = false;
        try {
          const adminSnap = await get(ref(db, `admins/${currentUser.uid}`));
          if (adminSnap.exists() && adminSnap.val() !== false) {
            userIsAdmin = true;
          }
        } catch (e) {
          console.warn("Admin check note:", e);
        }
        setIsAdmin(userIsAdmin);

        // Admins always have full authorized access; regular users need DIU email
        const authorized = userIsAdmin || isDiuEmail(currentUser.email);
        setIsAuthorized(authorized);

        if (authorized) {
          // Record member in community
          try {
            const memberRef = ref(db, `community/members/${currentUser.uid}`);
            const photo = getUserAvatarUrl(currentUser.photoURL, currentUser.email, currentUser.displayName);
            await set(memberRef, {
              uid: currentUser.uid,
              displayName: currentUser.displayName || currentUser.email.split("@")[0],
              email: currentUser.email,
              photoURL: photo,
              isFaculty: isFacultyEmail(currentUser.email),
              isAdmin: userIsAdmin,
              lastSeen: Date.now(),
            });
          } catch {
            // Ignore background sync errors
          }
          // Load user muted topics from settings if available
          try {
            const settingsSnap = await get(ref(db, `community/user_settings/${currentUser.uid}/mutedTopics`));
            if (settingsSnap.exists() && Array.isArray(settingsSnap.val())) {
              const remoteMuted = settingsSnap.val();
              setMutedTopicIds(remoteMuted);
              if (typeof window !== "undefined") {
                localStorage.setItem("diusync_muted_topics", JSON.stringify(remoteMuted));
              }
            }
          } catch {
            // Ignore settings load errors
          }
        }
      } else {
        setIsAuthorized(false);
        setIsAdmin(false);
        setRestriction(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. User Restriction Listener
  useEffect(() => {
    if (!user) {
      setRestriction(null);
      return;
    }

    const restRef = ref(db, `community/restrictions/${user.uid}`);
    const unsubscribe = onValue(
      restRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val() as CommunityRestriction;
          // Check if restriction is still valid
          if (data.restrictedUntil === -1 || data.restrictedUntil > Date.now()) {
            setRestriction(data);
          } else {
            setRestriction(null);
          }
        } else {
          setRestriction(null);
        }
      },
      (err) => {
        console.warn("Restriction fetch note:", err?.message || err);
        setRestriction(null);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // 3. Member Count Listener
  useEffect(() => {
    const membersRef = ref(db, "community/members");
    const unsubscribe = onValue(
      membersRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val();
          const count = Object.keys(val).length;
          setMemberCount(Math.max(count, 3));
        } else {
          setMemberCount(3);
        }
      },
      (err) => {
        console.warn("Members count note:", err?.message || err);
        setMemberCount(3);
      }
    );

    return () => unsubscribe();
  }, []);

  // 4. Topics Listener (Realtime synced from database)
  useEffect(() => {
    const topicsRef = ref(db, "community/topics");
    const unsubscribe = onValue(
      topicsRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: CommunityTopic[] = Object.entries(data).map(([id, val]: any) => ({
            id,
            ...val,
          }));
          // Ensure essential built-in topics like diu-notice exist in list
          for (const dt of DEFAULT_TOPICS) {
            if (!list.some((t) => t.id === dt.id)) {
              list.push(dt);
            }
          }
          list.sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            return (a.order || 0) - (b.order || 0);
          });
          const visible = isAdmin ? list : list.filter((t) => !t.isPrivate);
          setTopics(visible);
        } else {
          setTopics(DEFAULT_TOPICS);
        }
        setTopicsLoading(false);
      },
      (err) => {
        console.warn("Topics fetch note:", err?.message || err);
        setTopics(DEFAULT_TOPICS);
        setTopicsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [isAdmin]);

  // 5. Messages Listener for active topic
  useEffect(() => {
    if (!activeTopicId) {
      setMessages([]);
      setMessagesLoading(false);
      return;
    }

    setMessagesLoading(true);
    const messagesRef = query(
      ref(db, `community/messages/${activeTopicId}`),
      orderByChild("createdAt"),
      limitToLast(100)
    );

    isInitialLoadRef.current = true;

    const unsubscribe = onValue(
      messagesRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: CommunityMessage[] = Object.entries(data).map(
            ([id, val]: any) => ({
              id,
              ...val,
            })
          );
          list.sort((a, b) => a.createdAt - b.createdAt);

          // Play incoming sound if new message arrived after initial load and topic is not muted
          if (!isInitialLoadRef.current && list.length > 0) {
            const latestMsg = list[list.length - 1];
            if (latestMsg.userId !== user?.uid && !latestMsg.isSystemNotice) {
              if (activeTopicId && !mutedTopicIds.includes(activeTopicId)) {
                soundEngine.playReceived();
              }
            }
          }
          isInitialLoadRef.current = false;

          setMessages(list);
        } else {
          setMessages([]);
          isInitialLoadRef.current = false;
        }
        setMessagesLoading(false);
      },
      (err) => {
        console.warn("Messages subscription note:", err?.message || err);
        setMessages([]);
        setMessagesLoading(false);
      }
    );

    return () => unsubscribe();
  }, [activeTopicId, user?.uid, mutedTopicIds]);

  // 5.1 Real-Time Typing Presence Listener
  useEffect(() => {
    if (!activeTopicId) {
      setTypingUsers([]);
      return;
    }

    const typingRef = ref(db, `community/typing/${activeTopicId}`);
    const unsubscribe = onValue(typingRef, (snapshot) => {
      if (snapshot.exists()) {
        const val = snapshot.val();
        const now = Date.now();
        const activeTypers: string[] = [];

        Object.entries(val).forEach(([uid, data]: any) => {
          if (now - (data?.timestamp || 0) < 4000 && uid !== user?.uid) {
            activeTypers.push(data?.userName || "Someone");
          }
        });
        setTypingUsers(activeTypers);
      } else {
        setTypingUsers([]);
      }
    });

    return () => unsubscribe();
  }, [activeTopicId, user?.uid]);

  // 5.2 Real-Time Online Presence in Community
  useEffect(() => {
    const sessionId = Math.random().toString(36).substring(2, 10);
    const sessionRef = ref(db, `community/online/${sessionId}`);

    const updatePresence = () => {
      const payload = {
        sessionId,
        topicId: activeTopicId || "main-chat",
        userId: user?.uid || null,
        userName: user?.displayName || user?.email?.split("@")[0] || "Student",
        lastSeen: Date.now(),
      };
      set(sessionRef, payload).catch(() => {});
    };

    updatePresence();
    try {
      onDisconnect(sessionRef).remove().catch(() => {});
    } catch {}

    const heartbeat = setInterval(updatePresence, 25000);

    const allOnlineRef = ref(db, "community/online");
    const unsub = onValue(allOnlineRef, (snapshot) => {
      if (snapshot.exists()) {
        const val = snapshot.val();
        const now = Date.now();
        const activeSessions = Object.values(val).filter(
          (s: any) => now - (s?.lastSeen || 0) < 60000
        );
        const total = Math.max(1, activeSessions.length);
        setOnlineCount(total);

        if (activeTopicId) {
          const inTopic = activeSessions.filter((s: any) => s?.topicId === activeTopicId).length;
          setTopicOnlineCount(Math.max(1, inTopic));
        } else {
          setTopicOnlineCount(total);
        }
      } else {
        setOnlineCount(1);
        setTopicOnlineCount(1);
      }
    });

    return () => {
      clearInterval(heartbeat);
      remove(sessionRef).catch(() => {});
      unsub();
    };
  }, [activeTopicId, user?.uid, user?.displayName, user?.email]);

  // 5.3 Topic Mute & Unmute Notification Controls
  const toggleMuteTopic = useCallback(
    (topicId: string) => {
      setMutedTopicIds((prev) => {
        const isMuted = prev.includes(topicId);
        const updated = isMuted ? prev.filter((id) => id !== topicId) : [...prev, topicId];
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("diusync_muted_topics", JSON.stringify(updated));
          } catch {}
        }
        if (user?.uid) {
          set(ref(db, `community/user_settings/${user.uid}/mutedTopics`), updated).catch(() => {});
        }

        const topicObj = topics.find((t) => t.id === topicId);
        const title = topicObj?.title || "টপিক";
        if (isMuted) {
          toast.success(`🔔 "${title}" আনমিউট করা হয়েছে (নোটিফিকেশন চালু)`, { id: `mute-${topicId}` });
        } else {
          toast.info(`🔕 "${title}" মিউট করা হয়েছে (নোটিফিকেশন বন্ধ)`, { id: `mute-${topicId}` });
        }
        return updated;
      });
    },
    [topics, user?.uid]
  );

  const isTopicMuted = useCallback(
    (topicId: string) => {
      return mutedTopicIds.includes(topicId);
    },
    [mutedTopicIds]
  );

  // 6. Sign In with Google
  const loginWithGoogle = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);

      const email = result.user?.email || "";
      
      let userIsAdmin = false;
      try {
        const adminSnap = await get(ref(db, `admins/${result.user.uid}`));
        if (adminSnap.exists() && adminSnap.val() !== false) {
          userIsAdmin = true;
        }
      } catch (e) {
        console.warn("Admin check failed:", e);
      }

      if (!userIsAdmin && !isDiuEmail(email)) {
        await signOut(auth);
        setUser(null);
        setIsAuthorized(false);
        setIsAdmin(false);
        toast.error(
          `Access Denied: Only @diu.edu.bd or @daffodilvarsity.edu.bd emails are allowed. You signed in with ${email}.`,
          { duration: 6000 }
        );
        return false;
      }

      setIsAdmin(userIsAdmin);
      setIsAuthorized(true);

      if (userIsAdmin) {
        toast.success(`Welcome Administrator (${email})! Full community access enabled.`);
      } else {
        toast.success(`Welcome to DIU Sync Community! Verified as ${email}`);
      }
      return true;
    } catch (error: any) {
      if (error?.code === "auth/popup-closed-by-user" || error?.code === "auth/cancelled-popup-request") {
        return false;
      }
      console.warn("Community login warning:", error?.message || error);
      toast.error(getFriendlyErrorMessage(error, "Sign in was interrupted. Please try again."));
      return false;
    }
  }, []);

  // 7. Sign Out
  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      setUser(null);
      setIsAuthorized(false);
      setIsAdmin(false);
      setRestriction(null);
      toast.info("Logged out from Community");
    } catch (error: any) {
      toast.error("Failed to log out");
    }
  }, []);

  // 8. Send Message
  const sendMessage = useCallback(
    async (
      topicId: string,
      text: string,
      imageUrl?: string,
      replyTo?: { id: string; text: string; userName: string }
    ) => {
      if (!user || !user.email) {
        toast.error("You must sign in to send messages.");
        return false;
      }

      // Check permission: must be admin OR verified DIU email
      if (!isAdmin && !isDiuEmail(user.email)) {
        toast.error("Posting is restricted to verified @diu.edu.bd & @daffodilvarsity.edu.bd accounts.");
        return false;
      }

      // Check if user is under time-wise restriction
      if (restriction && !isAdmin) {
        const isPerm = restriction.restrictedUntil === -1;
        const isStillActive = isPerm || restriction.restrictedUntil > Date.now();
        if (isStillActive) {
          const timeMsg = isPerm
            ? "permanently"
            : `until ${new Date(restriction.restrictedUntil).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}`;
          toast.error(`Posting Restricted: You have been restricted ${timeMsg} by an admin. Reason: ${restriction.reason || "Community violation"}`);
          return false;
        }
      }

      const cleanText = text.trim();
      if (!cleanText && !imageUrl) {
        return false;
      }

      // 🛡️ Content Protection & Auto-Moderation Check (Slang & External Link Filter)
      if (cleanText && !isAdmin) {
        const modResult = inspectMessageContent(cleanText);
        if (!modResult.isAllowed) {
          try {
            // Get user strike count from Firebase
            const strikeRef = ref(db, `community/strikes/${user.uid}`);
            const strikeSnap = await get(strikeRef);
            const currentStrikes = strikeSnap.exists() ? Number(strikeSnap.val()) || 0 : 0;
            const newStrikes = currentStrikes + 1;
            await set(strikeRef, newStrikes);

            // Post an official auto-moderation warning card in chat
            const messagesRef = ref(db, `community/messages/${topicId}`);
            const noticeRef = push(messagesRef);
            // Prepare notice text and user warning
            let noticeText = "";
            let userWarning = "";

            if (modResult.reason === "phishing_link") {
              noticeText = `🚨 [Security Alert] A message from ${user.displayName || user.email.split("@")[0]} was blocked for suspected phishing/scam link (${modResult.offendingTerm || "malicious URL"}). (Strike ${newStrikes}/3)`;
              userWarning = `🚨 ক্ষতিকর ফিশিং বা স্ক্যাম লিংক সনাক্ত হয়েছে (${modResult.offendingTerm || ""})! DIU Community-তে নিরাপত্তা ঝুঁকি রয়েছে এমন লিংক পাঠানো সম্পূর্ণ নিষিদ্ধ।`;
            } else if (modResult.reason === "slang") {
              noticeText = `⚠️ [Auto-Moderation] A message from ${user.displayName || user.email.split("@")[0]} was removed for abusive language/slang. (Strike ${newStrikes}/3)`;
              userWarning = `⚠️ অনাকাঙ্ক্ষিত বা আপত্তিকর শব্দ সনাক্ত হয়েছে (${modResult.offendingTerm || ""})! অনুগ্রহ করে ক্যাম্পাসের শৃঙ্খলা বজায় রাখুন।`;
            } else {
              noticeText = `⚠️ [Auto-Moderation] A message from ${user.displayName || user.email.split("@")[0]} was removed for unauthorized external link(s). (Strike ${newStrikes}/3)`;
              userWarning = `⚠️ অননুমোদিত বহিরাগত লিংক পাওয়া গেছে (${modResult.offendingTerm || ""})! শুধুমাত্র অনুমোদিত একাডেমিক ও ক্যাম্পাস লিংক গ্রহণযোগ্য।`;
            }

            await set(noticeRef, {
              topicId,
              text: noticeText,
              userId: "system-moderator",
              userName: "Shield Bot 🛡️",
              userEmail: "moderator@diusync.com",
              userPhoto: "https://ui-avatars.com/api/?name=Shield+Bot&background=f87171&color=ffffff&bold=true",
              createdAt: Date.now(),
              isSystemNotice: true,
              noticeType: "moderation",
            });

            // If 3 strikes reached, automatically restrict for 24 hours
            if (newStrikes >= 3) {
              const restRef = ref(db, `community/restrictions/${user.uid}`);
              await set(restRef, {
                userId: user.uid,
                userEmail: user.email,
                userName: user.displayName || user.email.split("@")[0],
                restrictedUntil: Date.now() + 24 * 60 * 60 * 1000,
                restrictedBy: "Auto-Moderator",
                reason: "Auto-restricted: 3 community strikes for abusive language or unauthorized links",
                createdAt: Date.now(),
              });
              toast.error("৩টি স্ট্রাইক পাওয়ায় আপনার পোস্টিং সুবিধা ২৪ ঘণ্টার জন্য স্থগিত করা হয়েছে।", { duration: 6000 });
            } else {
              toast.error(userWarning, { duration: 5000 });
            }
          } catch (e) {
            console.warn("Moderation action note:", e);
          }
          return false;
        }
      }

      const activeTopic = topics.find((t) => t.id === topicId);
      // Locked topic check bypassed for admins
      if (!isAdmin && activeTopic?.isLocked) {
        toast.error("This topic is closed for posting.");
        return false;
      }

      try {
        const messagesRef = ref(db, `community/messages/${topicId}`);
        const newMsgRef = push(messagesRef);

        const now = Date.now();
        const avatar = getUserAvatarUrl(user.photoURL, user.email, user.displayName);

        const payload: Omit<CommunityMessage, "id"> = {
          topicId,
          text: cleanText,
          userId: user.uid,
          userName: user.displayName || user.email.split("@")[0],
          userEmail: user.email,
          userPhoto: avatar,
          createdAt: now,
          isFaculty: isFacultyEmail(user.email),
          isAdmin: isAdmin,
        };

        if (imageUrl) payload.imageUrl = imageUrl;
        if (replyTo) payload.replyTo = replyTo;

        await set(newMsgRef, payload);

        // Clear typing status
        try {
          await remove(ref(db, `community/typing/${topicId}/${user.uid}`));
        } catch {
          // ignore
        }

        // Play Telegram sent sound
        soundEngine.playSent();

        // Update topic last message preview in real-time
        const topicRef = ref(db, `community/topics/${topicId}`);
        const previewText = cleanText
          ? `${payload.userName}: ${cleanText.slice(0, 60)}`
          : `${payload.userName} sent an image`;

        await update(topicRef, {
          lastMessage: previewText,
          lastMessageTime: now,
        });

        return true;
      } catch (error: any) {
        console.warn("Send message issue:", error?.message || error);
        toast.error(getFriendlyErrorMessage(error, "Failed to send message. Please try again."));
        return false;
      }
    },
    [user, topics, isAdmin, restriction]
  );

  // 9. Delete Message (Admins can delete ANY user's message; users can delete their own)
  const deleteMessage = useCallback(
    async (topicId: string, messageId: string, authorId: string) => {
      if (!user || (!isAdmin && user.uid !== authorId)) {
        toast.error("You can only delete your own messages.");
        return false;
      }

      try {
        const msgRef = ref(db, `community/messages/${topicId}/${messageId}`);
        await remove(msgRef);
        toast.success("Message deleted");
        return true;
      } catch (error) {
        toast.error("Could not delete message");
        return false;
      }
    },
    [user, isAdmin]
  );

  // 10. Admin User Restriction Action (Telegram style time-wise mute)
  const restrictUser = useCallback(
    async (
      targetUserId: string,
      targetEmail: string,
      targetName: string,
      durationMinutes: number, // 60, 1440, 10080, -1 (perm), 0 (unmute)
      reason?: string
    ) => {
      if (!isAdmin) {
        toast.error("Only administrators can manage user restrictions.");
        return false;
      }

      try {
        const restRef = ref(db, `community/restrictions/${targetUserId}`);
        if (durationMinutes === 0) {
          await remove(restRef);
          toast.success(`Restrictions lifted for ${targetName}`);
          return true;
        }

        const restrictedUntil = durationMinutes === -1 ? -1 : Date.now() + durationMinutes * 60 * 1000;
        const newRestriction: CommunityRestriction = {
          userId: targetUserId,
          userEmail: targetEmail,
          userName: targetName,
          restrictedUntil,
          restrictedBy: user?.displayName || user?.email || "Admin",
          reason: reason || "Violation of community conduct",
          createdAt: Date.now(),
        };

        await set(restRef, newRestriction);

        const durationText =
          durationMinutes === -1
            ? "permanently"
            : durationMinutes >= 1440
            ? `for ${Math.round(durationMinutes / 1440)} day(s)`
            : `for ${durationMinutes} minutes`;

        toast.success(`User ${targetName} restricted ${durationText}.`);
        return true;
      } catch (err: any) {
        toast.error("Could not apply restriction: " + (err?.message || err));
        return false;
      }
    },
    [isAdmin, user]
  );

  // 11. Admin Topic Management: Pin / Unpin
  const togglePinTopic = useCallback(
    async (topic: CommunityTopic) => {
      if (!isAdmin) {
        toast.error("Only administrators can pin topics.");
        return false;
      }
      try {
        const topicRef = ref(db, `community/topics/${topic.id}`);
        await update(topicRef, { isPinned: !topic.isPinned });
        toast.success(topic.isPinned ? `Unpinned ${topic.title}` : `Pinned ${topic.title}`);
        return true;
      } catch (err: any) {
        toast.error("Failed to update topic: " + err.message);
        return false;
      }
    },
    [isAdmin]
  );

  // 12. Admin Topic Management: Lock / Unlock (Posting Permissions)
  const toggleLockTopic = useCallback(
    async (topic: CommunityTopic) => {
      if (!isAdmin) {
        toast.error("Only administrators can lock or unlock topics.");
        return false;
      }
      try {
        const topicRef = ref(db, `community/topics/${topic.id}`);
        await update(topicRef, { isLocked: !topic.isLocked });
        toast.success(
          topic.isLocked
            ? `Unlocked ${topic.title} (All members can post)`
            : `Locked ${topic.title} (Only admins can post)`
        );
        return true;
      } catch (err: any) {
        toast.error("Failed to update topic: " + err.message);
        return false;
      }
    },
    [isAdmin]
  );

  // 13. Admin Topic Management: Public / Private
  const togglePrivateTopic = useCallback(
    async (topic: CommunityTopic) => {
      if (!isAdmin) {
        toast.error("Only administrators can set private topics.");
        return false;
      }
      try {
        const topicRef = ref(db, `community/topics/${topic.id}`);
        await update(topicRef, { isPrivate: !topic.isPrivate });
        toast.success(
          topic.isPrivate
            ? `Made ${topic.title} public (Visible to everyone)`
            : `Made ${topic.title} private (Visible to admins only)`
        );
        return true;
      } catch (err: any) {
        toast.error("Failed to update topic: " + err.message);
        return false;
      }
    },
    [isAdmin]
  );

  // 14. Admin Topic Management: Create New Topic
  const createTopic = useCallback(
    async (newTopic: {
      title: string;
      icon: string;
      description?: string;
      isPinned?: boolean;
      isLocked?: boolean;
      isPrivate?: boolean;
    }) => {
      if (!isAdmin) {
        toast.error("Only administrators can create new topics.");
        return null;
      }
      try {
        const cleanSlug =
          newTopic.title
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || `topic-${Date.now()}`;

        const topicRef = ref(db, `community/topics/${cleanSlug}`);
        const now = Date.now();
        await set(topicRef, {
          id: cleanSlug,
          title: newTopic.title.trim(),
          icon: newTopic.icon.trim() || "💬",
          description: newTopic.description?.trim() || "",
          isPinned: Boolean(newTopic.isPinned),
          isLocked: Boolean(newTopic.isLocked),
          isPrivate: Boolean(newTopic.isPrivate),
          createdAt: now,
          order: topics.length + 1,
        });

        toast.success(`Topic "${newTopic.title}" created successfully!`);
        return cleanSlug;
      } catch (err: any) {
        toast.error("Failed to create topic: " + err.message);
        return null;
      }
    },
    [isAdmin, topics.length]
  );

  // 15. Admin Topic Management: Delete Topic
  const deleteTopic = useCallback(
    async (topicId: string, topicTitle: string) => {
      if (!isAdmin) {
        toast.error("Only administrators can delete topics.");
        return false;
      }
      try {
        await remove(ref(db, `community/topics/${topicId}`));
        await remove(ref(db, `community/messages/${topicId}`));
        toast.success(`Topic "${topicTitle}" deleted.`);
        return true;
      } catch (err: any) {
        toast.error("Failed to delete topic: " + err.message);
        return false;
      }
    },
    [isAdmin]
  );

  // 16. Real-time Typing Status
  const setTypingStatus = useCallback(
    async (topicId: string, isTyping: boolean) => {
      if (!user) return;
      try {
        const userTypingRef = ref(db, `community/typing/${topicId}/${user.uid}`);
        if (isTyping) {
          await set(userTypingRef, {
            userName: user.displayName || user.email?.split("@")[0] || "Someone",
            timestamp: Date.now(),
          });
        } else {
          await remove(userTypingRef);
        }
      } catch {
        // non-blocking
      }
    },
    [user]
  );

  // 17. Telegram Message Reactions (Toggle emoji reactions)
  const toggleReaction = useCallback(
    async (topicId: string, messageId: string, emoji: string) => {
      if (!user) {
        toast.error("Please sign in with your DIU email to react.");
        return false;
      }
      try {
        const reactionRef = ref(db, `community/messages/${topicId}/${messageId}/reactions/${emoji}`);
        const snap = await get(reactionRef);
        let userList: string[] = [];
        if (snap.exists() && Array.isArray(snap.val())) {
          userList = snap.val();
        }

        if (userList.includes(user.uid)) {
          userList = userList.filter((id) => id !== user.uid);
        } else {
          userList.push(user.uid);
          soundEngine.playSent();
        }

        if (userList.length === 0) {
          await remove(reactionRef);
        } else {
          await set(reactionRef, userList);
        }
        return true;
      } catch (err: any) {
        console.warn("Reaction issue:", err);
        return false;
      }
    },
    [user]
  );

  // 18. Telegram Pin Message in Topic
  const pinTopicMessage = useCallback(
    async (topicId: string, messageId: string, messageText: string, authorName: string) => {
      if (!isAdmin) {
        toast.error("Only administrators can pin messages in this topic.");
        return false;
      }
      try {
        const topicRef = ref(db, `community/topics/${topicId}`);
        await update(topicRef, {
          pinnedMessageId: messageId,
          pinnedMessageText: messageText.slice(0, 120),
          pinnedMessageAuthor: authorName,
        });

        const msgRef = ref(db, `community/messages/${topicId}/${messageId}`);
        await update(msgRef, { isPinned: true });

        soundEngine.playSent();
        toast.success("Message pinned to topic banner!");
        return true;
      } catch (err: any) {
        toast.error("Failed to pin message: " + err.message);
        return false;
      }
    },
    [isAdmin]
  );

  // 19. Telegram Unpin Message in Topic
  const unpinTopicMessage = useCallback(
    async (topicId: string) => {
      if (!isAdmin) {
        toast.error("Only administrators can unpin messages.");
        return false;
      }
      try {
        const topicRef = ref(db, `community/topics/${topicId}`);
        await update(topicRef, {
          pinnedMessageId: null,
          pinnedMessageText: null,
          pinnedMessageAuthor: null,
        });
        toast.success("Pinned message removed.");
        return true;
      } catch (err: any) {
        toast.error("Failed to unpin message: " + err.message);
        return false;
      }
    },
    [isAdmin]
  );

  // 20. Telegram Community Poll: Create Poll
  const sendPoll = useCallback(
    async (topicId: string, question: string, options: string[]) => {
      if (!user || !user.email) {
        toast.error("Please sign in to create a poll.");
        return false;
      }
      if (!isAdmin && !isDiuEmail(user.email)) {
        toast.error("Posting is restricted to verified DIU accounts.");
        return false;
      }
      const validOptions = options.map((o) => o.trim()).filter(Boolean);
      if (!question.trim() || validOptions.length < 2) {
        toast.error("Poll must have a question and at least 2 options.");
        return false;
      }

      try {
        const messagesRef = ref(db, `community/messages/${topicId}`);
        const newMsgRef = push(messagesRef);
        const now = Date.now();
        const avatar = getUserAvatarUrl(user.photoURL, user.email, user.displayName);

        const pollPayload: CommunityPoll = {
          question: question.trim(),
          creatorId: user.uid,
          options: validOptions.map((opt, idx) => ({
            id: `opt_${idx}`,
            text: opt,
            votes: [],
          })),
        };

        const payload: Omit<CommunityMessage, "id"> = {
          topicId,
          text: `📊 Poll: ${question.trim()}`,
          userId: user.uid,
          userName: user.displayName || user.email.split("@")[0],
          userEmail: user.email,
          userPhoto: avatar,
          createdAt: now,
          isFaculty: isFacultyEmail(user.email),
          isAdmin: isAdmin,
          poll: pollPayload,
        };

        await set(newMsgRef, payload);

        // Update topic last message
        const topicRef = ref(db, `community/topics/${topicId}`);
        await update(topicRef, {
          lastMessage: `📊 Poll: ${question.trim().slice(0, 50)}`,
          lastMessageTime: now,
        });

        soundEngine.playSent();
        toast.success("Poll created successfully!");
        return true;
      } catch (err: any) {
        toast.error("Failed to create poll: " + err.message);
        return false;
      }
    },
    [user, isAdmin]
  );

  // 21. Telegram Community Poll: Vote
  const votePoll = useCallback(
    async (topicId: string, messageId: string, optionId: string) => {
      if (!user) {
        toast.error("Please sign in to vote in this poll.");
        return false;
      }
      try {
        const pollRef = ref(db, `community/messages/${topicId}/${messageId}/poll`);
        const snap = await get(pollRef);
        if (!snap.exists()) return false;

        const poll: CommunityPoll = snap.val();
        if (poll.isClosed) {
          toast.error("This poll has been closed.");
          return false;
        }

        const updatedOptions = poll.options.map((opt) => {
          let currentVotes = Array.isArray(opt.votes) ? [...opt.votes] : [];
          if (opt.id === optionId) {
            if (currentVotes.includes(user.uid)) {
              currentVotes = currentVotes.filter((id) => id !== user.uid);
            } else {
              currentVotes.push(user.uid);
            }
          } else {
            currentVotes = currentVotes.filter((id) => id !== user.uid);
          }
          return { ...opt, votes: currentVotes };
        });

        await update(pollRef, { options: updatedOptions });
        soundEngine.playSent();
        return true;
      } catch (err: any) {
        console.warn("Poll vote note:", err);
        return false;
      }
    },
    [user]
  );

  // 22. Emergency Blood Request Card & Bot Matching System
  const sendBloodRequest = useCallback(
    async (topicId: string, data: CommunityBloodRequest) => {
      if (!user || !user.email) {
        toast.error("Please sign in to request blood.");
        return false;
      }
      if (!isAdmin && !isDiuEmail(user.email)) {
        toast.error("Posting is restricted to verified DIU accounts.");
        return false;
      }

      try {
        const messagesRef = ref(db, `community/messages/${topicId}`);
        const newMsgRef = push(messagesRef);
        const now = Date.now();
        const avatar = getUserAvatarUrl(user.photoURL, user.email, user.displayName);

        const summaryText = `🚨 জরুরি রক্ত প্রয়োজন (${data.bloodGroup}) - ${data.hospital}`;

        const payload: Omit<CommunityMessage, "id"> = {
          topicId,
          text: summaryText,
          userId: user.uid,
          userName: user.displayName || user.email.split("@")[0],
          userEmail: user.email,
          userPhoto: avatar,
          createdAt: now,
          isFaculty: isFacultyEmail(user.email),
          isAdmin: isAdmin,
          bloodRequest: data,
        };

        await set(newMsgRef, payload);

        // Update topic last message
        const topicRef = ref(db, `community/topics/${topicId}`);
        await update(topicRef, {
          lastMessage: `🩸 ${data.bloodGroup} Blood Request at ${data.hospital}`,
          lastMessageTime: now,
        });

        // 1. Play alert sound
        soundEngine.playBloodAlert();

        // 2. Broadcast FCM Push Notification to all users
        try {
          await fetch("/api/fcm/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: `🚨 জরুরি রক্তের আবেদন! (${data.bloodGroup})`,
              description: `হাসপাতাল: ${data.hospital} | রক্তদানের সময়: ${data.donationTime} (${data.donationDate}) | যোগাযোগ: ${data.contact}`,
              link: `/community/blood-donate`,
            }),
          });
        } catch (fcmErr) {
          console.warn("FCM push note error:", fcmErr);
        }

        // 3. Match registered donors from database and post an interactive card visible ONLY to requester!
        try {
          const donorsSnap = await get(ref(db, "blood_donors"));
          if (donorsSnap.exists()) {
            const allDonors = donorsSnap.val();
            const matched: MatchedDonor[] = [];

            Object.entries(allDonors).forEach(([key, d]: any) => {
              if (
                d.bloodGroup &&
                d.bloodGroup.trim().toUpperCase() === data.bloodGroup.trim().toUpperCase()
              ) {
                matched.push({
                  id: key,
                  name: d.name || "Donor",
                  bloodGroup: d.bloodGroup,
                  phone: d.phone || "",
                  department: d.department || "",
                  batch: d.batch || "",
                  lastDonationDate: d.lastDonationDate || "",
                });
              }
            });

            if (matched.length > 0) {
              const botMsgRef = push(messagesRef);
              const botPayload: Omit<CommunityMessage, "id"> = {
                topicId,
                text: `DIU Sync Assistant: We matched ${matched.length} registered ${data.bloodGroup} donor(s) from DIU Sync database. Contact them below:`,
                userId: "diusync-bot",
                userName: "DIU Sync Bot 🤖",
                userEmail: "bot@diusync.com",
                userPhoto: "https://ui-avatars.com/api/?name=DIU+Bot&background=e17076&color=ffffff&bold=true",
                createdAt: now + 500,
                isSystemNotice: true,
                noticeType: "bot",
                targetUserId: user.uid, // ONLY the requester (and admins) can see this
                botData: {
                  bloodGroup: data.bloodGroup,
                  matchedDonors: matched,
                },
              };
              await set(botMsgRef, botPayload);
            }
          }
        } catch (donorErr) {
          console.warn("Donor match check error:", donorErr);
        }

        toast.success("জরুরি রক্তের আবেদন সফলভাবে পোস্ট করা হয়েছে এবং নোটিফিকেশন পাঠানো হয়েছে!");
        return true;
      } catch (err: any) {
        toast.error("Failed to post blood request: " + err.message);
        return false;
      }
    },
    [user, isAdmin]
  );

  return {
    user,
    authLoading,
    isAuthorized,
    isAdmin,
    restriction,
    topics,
    topicsLoading,
    messages,
    messagesLoading,
    memberCount,
    loginWithGoogle,
    logout,
    sendMessage,
    deleteMessage,
    restrictUser,
    createTopic,
    togglePinTopic,
    toggleLockTopic,
    togglePrivateTopic,
    deleteTopic,
    // Presence & Typing
    typingUsers,
    setTypingStatus,
    onlineCount,
    topicOnlineCount,
    // Topic Mute & Notifications
    mutedTopicIds,
    toggleMuteTopic,
    isTopicMuted,
    // Interactions
    toggleReaction,
    pinTopicMessage,
    unpinTopicMessage,
    sendPoll,
    votePoll,
    sendBloodRequest,
  };
}
