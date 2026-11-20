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
    const rawBody = await request.json();
    const { title, body, link, image, topic = 'all_users' } = rawBody;

    // 2. Server-side Validation
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return NextResponse.json({ error: 'Title is required and must be text.' }, { status: 400 });
    }
    if (!body || typeof body !== 'string' || body.trim().length === 0) {
      return NextResponse.json({ error: 'Body is required and must be text.' }, { status: 400 });
    }

    if (title.length > 200) {
      return NextResponse.json({ error: 'Title exceeds maximum length of 200 characters.' }, { status: 400 });
    }
    if (body.length > 1500) {
      return NextResponse.json({ error: 'Body exceeds maximum length of 1500 characters.' }, { status: 400 });
    }

    // Sanitize link
    let targetLink = 'https://www.diusync.com';
    if (link && typeof link === 'string') {
      const cleanLink = link.trim();
      if (cleanLink.startsWith('https://') || cleanLink.startsWith('http://') || cleanLink.startsWith('/')) {
        targetLink = cleanLink;
      }
    }

    // Sanitize topic
    const cleanTopic = String(topic).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50) || 'all_users';

    if (!adminMessaging) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    console.log(`[AUDIT] Broadcast triggered by admin ${authCheck.admin.email || authCheck.admin.uid} to topic: ${cleanTopic}`);

    const message: any = {
      topic,
      notification: {
        title,
        body,
        ...(image ? { image } : {})
      },
      data: {
        title: String(title),
        body: String(body),
        link: String(targetLink),
        url: String(targetLink),
        ...(image ? { image: String(image) } : {})
      },
      android: {
        priority: 'high',
        notification: {
          priority: 'max',
          defaultSound: true,
          defaultVibrateTimings: true,
        },
      },
      apns: {
        headers: {
          'apns-priority': '10',
        },
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
          },
        },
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
          vibrate: [200, 100, 200, 100, 200, 100, 200],
          requireInteraction: true,
          actions: [
            {
              action: 'open',
              title: 'View Details'
            },
            {
              action: 'close',
              title: 'Dismiss'
            }
          ],
          ...(image ? { image } : {})
        },
      },
    };

    // 1. Send to topic
    let topicResponse: any = null;
    try {
      topicResponse = await adminMessaging.send(message);
      console.log('[API/Broadcast] Topic broadcast sent:', topicResponse);
    } catch (tErr) {
      console.error('[API/Broadcast] Topic broadcast error:', tErr);
    }

    // 2. Also send directly to all registered tokens for INSTANT delivery
    let multicastDelivered = 0;
    const db = adminDb;
    if (db) {
      try {
        const tokensSnap = await db.ref('fcm_tokens').once('value');
        const tokenEntries = tokensSnap.val() || {};
        const allTokens: string[] = Object.values(tokenEntries)
          .map((entry: any) => entry.token)
          .filter((t: any) => typeof t === 'string' && t.length > 20);

        if (allTokens.length > 0) {
          for (let i = 0; i < allTokens.length; i += 500) {
            const batch = allTokens.slice(i, i + 500);
            const multicastRes = await adminMessaging.sendEachForMulticast({
              tokens: batch,
              notification: message.notification,
              data: message.data,
              webpush: message.webpush,
            });
            multicastDelivered += multicastRes.successCount;

            // Remove unregistered/dead tokens
            multicastRes.responses.forEach(async (resp, idx) => {
              if (!resp.success && resp.error?.code === 'messaging/registration-token-not-registered') {
                const badToken = batch[idx];
                const badKey = Buffer.from(badToken).toString('base64url').slice(-40);
                await db.ref(`fcm_tokens/${badKey}`).remove().catch(() => {});
              }
            });
          }
        }
      } catch (tokenErr) {
        console.warn('[API/Broadcast] Multicast to direct tokens error:', tokenErr);
      }
    }

    return NextResponse.json({
      success: true,
      messageId: topicResponse,
      directDeliveredCount: multicastDelivered
    });
  } catch (error: any) {
    console.error('Broadcast error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
