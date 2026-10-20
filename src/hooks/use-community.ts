"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ref,
  onValue,
  push,
  set,
  remove,
  query,
  orderByChild,
  limitToLast,
  update,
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
  DEFAULT_TOPICS,
  isDiuEmail,
  isFacultyEmail,
} from "@/lib/community-types";
import { toast } from "sonner";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";

export function useCommunity(activeTopicId?: string | null) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [topics, setTopics] = useState<CommunityTopic[]>(DEFAULT_TOPICS);
  const [topicsLoading, setTopicsLoading] = useState(true);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [memberCount, setMemberCount] = useState<number>(3); // Matches screenshot default

  // 1. Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (currentUser && currentUser.email) {
        const authorized = isDiuEmail(currentUser.email);
        setIsAuthorized(authorized);

        if (authorized) {
          // Record member in community
          try {
            const memberRef = ref(db, `community/members/${currentUser.uid}`);
            await set(memberRef, {
              uid: currentUser.uid,
              displayName: currentUser.displayName || currentUser.email.split("@")[0],
              email: currentUser.email,
              photoURL: currentUser.photoURL || null,
              isFaculty: isFacultyEmail(currentUser.email),
              lastSeen: Date.now(),
            });
          } catch {
            // Ignore background sync errors
          }
        }
      } else {
        setIsAuthorized(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. Member Count Listener
  useEffect(() => {
    const membersRef = ref(db, "community/members");
    const unsubscribe = onValue(membersRef, (snapshot) => {
      if (snapshot.exists()) {
        const val = snapshot.val();
        const count = Object.keys(val).length;
        setMemberCount(Math.max(count, 3));
      } else {
        setMemberCount(3);
      }
    });

    return () => unsubscribe();
  }, []);

  // 3. Topics Listener (Falls back to DEFAULT_TOPICS)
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
          list.sort((a, b) => (a.order || 0) - (b.order || 0));
          setTopics(list);
        } else {
          // Seed defaults into database if not present
          DEFAULT_TOPICS.forEach((t) => {
            const topicItemRef = ref(db, `community/topics/${t.id}`);
            set(topicItemRef, t).catch(() => {});
          });
          setTopics(DEFAULT_TOPICS);
        }
        setTopicsLoading(false);
      },
      () => {
        setTopics(DEFAULT_TOPICS);
        setTopicsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // 4. Messages Listener for active topic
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
          setMessages(list);
        } else {
          setMessages([]);
        }
        setMessagesLoading(false);
      },
      (err) => {
        console.error("Messages fetch error:", err);
        setMessagesLoading(false);
      }
    );

    return () => unsubscribe();
  }, [activeTopicId]);

  // 5. Sign In with Google (@diu.edu.bd or @daffodilvarsity.edu.bd only)
  const loginWithGoogle = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      // Prompt user to select account
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);

      const email = result.user?.email || "";
      if (!isDiuEmail(email)) {
        await signOut(auth);
        setUser(null);
        setIsAuthorized(false);
        toast.error(
          `Access Denied: Only @diu.edu.bd or @daffodilvarsity.edu.bd emails are allowed. You signed in with ${email}.`,
          { duration: 6000 }
        );
        return false;
      }

      toast.success(`Welcome to DIU Sync Community! Verified as ${email}`);
      return true;
    } catch (error: any) {
      console.error("Community login error:", error);
      toast.error(getFriendlyErrorMessage(error, "Sign in was interrupted. Please try again."));
      return false;
    }
  }, []);

  // 6. Sign Out
  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      setUser(null);
      setIsAuthorized(false);
      toast.info("Logged out from Community");
    } catch (error: any) {
      toast.error("Failed to log out");
    }
  }, []);

  // 7. Send Message
  const sendMessage = useCallback(
    async (
      topicId: string,
      text: string,
      imageUrl?: string,
      replyTo?: { id: string; text: string; userName: string }
    ) => {
      if (!user || !user.email) {
        toast.error("You must sign in with your DIU email to send messages.");
        return false;
      }

      if (!isDiuEmail(user.email)) {
        toast.error("Posting is restricted to verified @diu.edu.bd & @daffodilvarsity.edu.bd accounts.");
        return false;
      }

      const cleanText = text.trim();
      if (!cleanText && !imageUrl) {
        return false;
      }

      const activeTopic = topics.find((t) => t.id === topicId);
      if (activeTopic?.isLocked) {
        toast.error("This topic is closed for posting.");
        return false;
      }

      try {
        const messagesRef = ref(db, `community/messages/${topicId}`);
        const newMsgRef = push(messagesRef);

        const now = Date.now();
        const payload: Omit<CommunityMessage, "id"> = {
          topicId,
          text: cleanText,
          userId: user.uid,
          userName: user.displayName || user.email.split("@")[0],
          userEmail: user.email,
          userPhoto: user.photoURL || null,
          createdAt: now,
          isFaculty: isFacultyEmail(user.email),
        };

        if (imageUrl) payload.imageUrl = imageUrl;
        if (replyTo) payload.replyTo = replyTo;

        await set(newMsgRef, payload);

        // Update topic last message preview
        const topicRef = ref(db, `community/topics/${topicId}`);
        await update(topicRef, {
          lastMessage: cleanText
            ? `${payload.userName}: ${cleanText.slice(0, 50)}`
            : `${payload.userName} sent an image`,
          lastMessageTime: now,
        });

        return true;
      } catch (error: any) {
        console.error("Send message error:", error);
        toast.error(getFriendlyErrorMessage(error, "Failed to send message. Please try again."));
        return false;
      }
    },
    [user, topics]
  );

  // 8. Delete Message (own message only)
  const deleteMessage = useCallback(
    async (topicId: string, messageId: string, authorId: string) => {
      if (!user || user.uid !== authorId) {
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
    [user]
  );

  return {
    user,
    authLoading,
    isAuthorized,
    topics,
    topicsLoading,
    messages,
    messagesLoading,
    memberCount,
    loginWithGoogle,
    logout,
    sendMessage,
    deleteMessage,
  };
}
