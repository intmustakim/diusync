import { NextResponse } from 'next/server';
import { adminMessaging, adminDb } from '@/lib/firebase-admin';
import { verifyAdminRequest } from '@/lib/server-auth';

export async function POST(request: Request) {
  // 1. Enforce Admin Authentication
  const authCheck = await verifyAdminRequest(request);
  if (!authCheck.authorized) {
    return authCheck.response;
  }

  try {
    const body = await request.json();
    const { title, description, link, topic = 'all_users', token } = body;

    // 2. Server-side Validation
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return NextResponse.json({ error: 'Title is required and must be text.' }, { status: 400 });
    }
    if (title.length > 200) {
      return NextResponse.json({ error: 'Title exceeds maximum length of 200 characters.' }, { status: 400 });
    }

    if (!adminMessaging) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    const targetLink = typeof link === 'string' && (link.startsWith('http') || link.startsWith('/'))
      ? link
      : 'https://www.diusync.com/academic';
    const bodyText = typeof description === 'string' ? description.slice(0, 1500) : 'New update available';

    const message: any = {
      notification: {
        title,
        body: bodyText,
      },
      data: {
        title: String(title),
        body: String(bodyText),
        link: String(targetLink),
        url: String(targetLink),
      },
      webpush: {
        headers: {
          Urgency: 'high',
        },
        fcmOptions: {
          link: targetLink,
        },
        notification: {
          icon: '/icon-192x192.png',
          badge: '/icon-192x192.png',
          vibrate: [200, 100, 200, 100, 200],
          requireInteraction: true,
        },
      },
    };

    // If a specific target device token is provided (Instant Direct Push):
    if (token) {
      message.token = token;
      const response = await adminMessaging.send(message);
      console.log('[API/FCM/Send] Sent direct to token:', response);
      return NextResponse.json({ success: true, messageId: response, mode: 'direct_token' });
    }

    // Otherwise send to topic
    message.topic = topic;
    const topicResponse = await adminMessaging.send(message);
    console.log('[API/FCM/Send] Successfully sent to topic:', topicResponse);

    // Also send directly to active stored tokens for instant delivery
    let directCount = 0;
    if (adminDb && topic === 'all_users') {
      try {
        const snap = await adminDb.ref('fcm_tokens').once('value');
        const entries = snap.val() || {};
        const allTokens: string[] = Object.values(entries)
          .map((e: any) => e.token)
          .filter((t: any) => typeof t === 'string' && t.length > 20);

        if (allTokens.length > 0) {
          for (let i = 0; i < allTokens.length; i += 500) {
            const batch = allTokens.slice(i, i + 500);
            const mRes = await adminMessaging.sendEachForMulticast({
              tokens: batch,
              notification: message.notification,
              data: message.data,
              webpush: message.webpush,
            });
            directCount += mRes.successCount;
          }
        }
      } catch (mErr) {
        console.warn('[API/FCM/Send] Multicast error:', mErr);
      }
    }
    
    return NextResponse.json({
      success: true,
      messageId: topicResponse,
      mode: 'topic_and_multicast',
      directDeliveredCount: directCount
    });
  } catch (error: any) {
    console.error('[API/FCM/Send] Error sending message:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
