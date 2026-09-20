import { NextResponse } from 'next/server';
import { adminMessaging } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  console.log('[API/Subscribe] Endpoint hit');
  try {
    const body = await request.json();
    console.log('[API/Subscribe] Request body:', body);
    
    const { token } = body;

    if (!token) {
      console.log('[API/Subscribe] Missing token');
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    if (!adminMessaging) {
      console.error('[API/Subscribe] adminMessaging is null. Firebase Admin not initialized.');
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    console.log('[API/Subscribe] Subscribing token to all_users topic...');
    const response = await adminMessaging.subscribeToTopic([token], 'all_users');
    console.log('[API/Subscribe] Subscription response:', response);
    
    if (response.failureCount > 0) {
      console.error('[API/Subscribe] Failed to subscribe token:', response.errors);
      return NextResponse.json({ error: 'Subscription failed: ' + response.errors[0]?.error?.message }, { status: 500 });
    }

    console.log('[API/Subscribe] Success');
    return NextResponse.json({ success: true, message: 'Subscribed successfully' });
  } catch (error: any) {
    console.error('[API/Subscribe] Unhandled error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
