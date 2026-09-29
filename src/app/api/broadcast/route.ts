import { NextResponse } from 'next/server';
import { adminMessaging } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  try {
    const { title, body, link, image, topic = 'all_users' } = await request.json();

    if (!title || !body) {
      return NextResponse.json({ error: 'Title and body are required' }, { status: 400 });
    }

    if (!adminMessaging) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    const message: any = {
      topic,
      notification: {
        title,
        body,
        ...(image ? { image } : {})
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
          link: link || 'https://www.diusync.com',
        },
        notification: {
          icon: '/icon-512x512.png',
          badge: '/icon-192x192.png',
          vibrate: [200, 100, 200, 100, 200, 100, 200], // More noticeable vibration pattern
          requireInteraction: true, // Notification stays until user interacts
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

    const response = await adminMessaging.send(message);

    return NextResponse.json({ success: true, messageId: response });
  } catch (error: any) {
    console.error('Broadcast error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
