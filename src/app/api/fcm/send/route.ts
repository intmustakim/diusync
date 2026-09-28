import { NextResponse } from 'next/server';
import { adminMessaging } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, description, link } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    if (!adminMessaging) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    const message = {
      notification: {
        title,
        body: description || 'New update available',
      },
      webpush: {
        fcmOptions: {
          link: link || 'https://diusync.com/academic',
        },
      },
      topic: 'all_users', // Subscribing to all users
    };

    const response = await adminMessaging.send(message);
    console.log('[API/FCM/Send] Successfully sent message:', response);
    
    return NextResponse.json({ success: true, messageId: response });
  } catch (error: any) {
    console.error('[API/FCM/Send] Error sending message:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
