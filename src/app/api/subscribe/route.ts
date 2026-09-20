import { NextResponse } from 'next/server';
import { adminMessaging } from '@/lib/firebase-admin';

export async function POST(request: Request) {
  try {
    const { token, savedRoutine } = await request.json();

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 });
    }

    if (!adminMessaging) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    // Subscribe the device token to the 'all_users' topic
    const response = await adminMessaging.subscribeToTopic([token], 'all_users');
    
    if (response.failureCount > 0) {
      console.error('Failed to subscribe token:', response.errors);
      return NextResponse.json({ error: 'Subscription failed' }, { status: 500 });
    }

    const { adminDb } = await import('@/lib/firebase-admin');
    if (adminDb && savedRoutine) {
      await adminDb.ref(`subscribers/${token}`).set({
        ...savedRoutine,
        updatedAt: new Date().toISOString()
      });
    }

    return NextResponse.json({ success: true, message: 'Subscribed successfully' });
  } catch (error: any) {
    console.error('Subscription error:', error);
    const errorDetails = error?.message || error?.toString() || 'Unknown error';
    return NextResponse.json({ error: `Server Error: ${errorDetails}` }, { status: 500 });
  }
}
