import { NextResponse } from 'next/server';
import { adminDb, adminMessaging } from '@/lib/firebase-admin';

// Revalidate every 0 seconds to ensure it's always fresh when called by Cron
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    // Authenticate the cron request (Optional but recommended, e.g. checking a secret token)
    const authHeader = request.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    if (!adminDb || !adminMessaging) {
      return NextResponse.json({ error: 'Firebase Admin not initialized' }, { status: 500 });
    }

    const now = new Date();
    // Use Bangladesh time for routine comparison
    const bdTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
    const currentDay = bdTime.toLocaleDateString("en-US", { weekday: "long" });
    
    // Get all subscribers
    const snapshot = await adminDb.ref('subscribers').once('value');
    const subscribers = snapshot.val();
    
    if (!subscribers) {
      return NextResponse.json({ success: true, message: 'No subscribers found' });
    }

    const notificationsSent: string[] = [];

    // Note: In a production scale with thousands of users, it's better to group by (department+batch+section)
    // and fetch the routine once per group. Here we will optimize by grouping.
    
    const groups: { [key: string]: string[] } = {};
    for (const [token, data] of Object.entries(subscribers)) {
      const routineData = data as any;
      if (!routineData.department || !routineData.batch || !routineData.section) continue;
      const groupKey = `${routineData.department}_${routineData.batch}_${routineData.section}`;
      if (!groups[groupKey]) groups[groupKey] = [];
      groups[groupKey].push(token);
    }

    // For each unique class group, fetch the routine
    for (const [groupKey, tokens] of Object.entries(groups)) {
      const [dept, batch, section] = groupKey.split('_');
      
      // Fetch routine version (Optimization: This would ideally be cached or fetched once per dept)
      const versionSnap = await adminDb.ref(`routines/${dept}/version`).once('value');
      const versionId = versionSnap.val();
      if (!versionId) continue;

      // Fetch classes for this batch & section
      const classesSnap = await adminDb.ref(`routines/${dept}/${versionId}/classes`).once('value');
      const allClasses = classesSnap.val();
      if (!allClasses) continue;

      // Filter classes for today and this specific batch/section
      const todayClasses = (allClasses as any[]).filter(c => 
        c.day === currentDay && 
        c.batch === batch && 
        c.section === section
      );

      for (const cls of todayClasses) {
        // Parse class time
        const timeMatch = cls.startTime.match(/(\d+):(\d+)\s+(AM|PM)/i);
        if (!timeMatch) continue;

        let hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);
        const period = timeMatch[3].toUpperCase();

        if (period === "PM" && hours !== 12) hours += 12;
        if (period === "AM" && hours === 12) hours = 0;

        const classTime = new Date(bdTime);
        classTime.setHours(hours, minutes, 0, 0);

        const diffMinutes = (classTime.getTime() - bdTime.getTime()) / (1000 * 60);

        // If class is exactly 10-15 minutes away
        if (diffMinutes > 0 && diffMinutes <= 15) {
          // Send multicast to all tokens in this group
          const message = {
            notification: {
              title: 'Upcoming Class in 15 mins!',
              body: `${cls.courseName} (${cls.courseCode})\nRoom: ${cls.room}\nTime: ${cls.startTime}`,
            },
            tokens: tokens, // Array of device tokens
          };

          try {
            const response = await adminMessaging.sendMulticast(message);
            notificationsSent.push(`${cls.courseCode} -> ${response.successCount} users`);
          } catch (e) {
            console.error(`Error sending push for ${cls.courseCode}:`, e);
          }
        }
      }
    }

    return NextResponse.json({ 
      success: true, 
      sent: notificationsSent,
      timestamp: bdTime.toISOString()
    });

  } catch (error: any) {
    console.error('Cron job error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
