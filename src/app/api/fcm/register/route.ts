import { NextResponse } from 'next/server';
import { adminMessaging, adminDb } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, topics = ['all_users'] } = body;

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    if (!adminMessaging) {
      console.error('[API/Subscribe] adminMessaging is null. Firebase Admin not initialized.');
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    // 1. Subscribe token to topics via Firebase Admin
    const results = [];
    for (const topic of topics) {
      try {
        const response = await adminMessaging.subscribeToTopic([token], topic);
        if (response.failureCount > 0) {
          console.error(`[API/Subscribe] Failed to subscribe token to ${topic}:`, response.errors);
          results.push({ topic, status: 'failed', error: response.errors[0]?.error?.message });
        } else {
          results.push({ topic, status: 'success' });
        }
      } catch (topicError: any) {
        console.error(`[API/Subscribe] Error subscribing to ${topic}:`, topicError);
        results.push({ topic, status: 'failed', error: topicError.message });
      }
    }

    // 2. Save active token in Firebase Realtime Database for instant direct multicast
    if (adminDb) {
      try {
        const tokenKey = Buffer.from(token).toString('base64url').slice(-40);
        await adminDb.ref(`fcm_tokens/${tokenKey}`).set({
          token,
          topics,
          updatedAt: Date.now(),
          userAgent: request.headers.get('user-agent') || 'Unknown',
        });
        console.log(`[API/Subscribe] Successfully stored token ${tokenKey} in database.`);
      } catch (dbErr) {
        console.warn('[API/Subscribe] Could not persist token to database:', dbErr);
      }
    }

    return NextResponse.json({ success: true, message: 'Subscribed to topics and stored token', results });
  } catch (error: any) {
    console.error('[API/Subscribe] Unhandled error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
