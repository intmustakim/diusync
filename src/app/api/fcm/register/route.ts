import { NextResponse } from 'next/server';
import { adminMessaging } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  console.log('[API/Subscribe] Endpoint hit');
  try {
    const body = await request.json();
    console.log('[API/Subscribe] Request body:', body);
    
    const { token, topics = ['all_users'] } = body;

    if (!token) {
      console.log('[API/Subscribe] Missing token');
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    if (!adminMessaging) {
      console.error('[API/Subscribe] adminMessaging is null. Firebase Admin not initialized.');
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    console.log(`[API/Subscribe] Subscribing token to topics: ${topics.join(', ')}`);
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

    console.log('[API/Subscribe] Success');
    return NextResponse.json({ success: true, message: 'Subscribed to topics', results });
  } catch (error: any) {
    console.error('[API/Subscribe] Unhandled error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
