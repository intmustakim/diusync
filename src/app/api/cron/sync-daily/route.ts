import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { verifyCronRequest } from "@/lib/server-auth";

export const maxDuration = 300; // 5 minutes max duration for Vercel
export const dynamic = "force-dynamic";

const TRANSPORT_API_URL = "https://webbackend.daffodilvarsity.edu.bd/api/v2/public/transport";

function normalizeName(name: string) {
  let cleaned = name.toLowerCase();
  const prefixes = ["mr.", "ms.", "dr.", "prof.", "professor", "md.", "mr ", "ms ", "dr ", "prof ", "md "];
  let removed = true;
  while (removed) {
    removed = false;
    for (const prefix of prefixes) {
      if (cleaned.startsWith(prefix)) {
        cleaned = cleaned.substring(prefix.length).trim();
        removed = true;
      }
    }
  }
  return cleaned.replace(/[^a-z0-9]/g, "");
}

async function syncTransport() {
  if (!adminDb) return;
  try {
    const response = await fetch(TRANSPORT_API_URL);
    if (!response.ok) throw new Error("Failed to fetch transport data");
    const transportData = await response.json();
    await adminDb.ref("transportData").set({
      transport: transportData,
      lastUpdated: Date.now(),
    });
    console.log("Transport data synced successfully");
  } catch (error) {
    console.error("Transport sync error:", error);
  }
}

async function syncFacultyImages() {
  if (!adminDb) return;
  try {
    const snapshot = await adminDb.ref("faculty").once("value");
    if (!snapshot.exists()) return;

    const facultyData = snapshot.val();
    const facultyArray = Object.entries(facultyData).map(([id, data]: any) => ({
      id,
      ...data,
    }));

    // Identify unique departments to scrape
    const departments = new Set<string>();
    for (const fac of facultyArray) {
      if (fac.department) {
        departments.add(fac.department.toLowerCase());
      }
    }

    const imageMap = new Map<string, string>(); // normalizedName -> imageUrl

    // Fetch up to 10 pages for each department
    const scrapePromises = [];
    for (const dept of Array.from(departments)) {
      for (let i = 0; i < 10; i++) {
        const offset = i === 0 ? "" : `/${i * 20}`;
        const url = `https://faculty.daffodilvarsity.edu.bd/teachers/${dept}${offset}`;
        scrapePromises.push(
          fetch(url, { next: { revalidate: 0 } }) // no cache for cron
            .then((res) => (res.ok ? res.text() : ""))
            .catch(() => "")
        );
      }
    }

    const htmlPages = await Promise.all(scrapePromises);

    for (const html of htmlPages) {
      if (!html) continue;
      const blocks = html.split('<li class="item');
      for (let i = 1; i < blocks.length; i++) {
        const block = blocks[i];
        const nameMatch = block.match(/<a class="fox"[^>]*>([^<]+)<\/a>/i);
        const imgMatch = block.match(/<img[^>]+src="([^"]+)"/i);

        if (nameMatch && imgMatch) {
          const teacherName = nameMatch[1].trim();
          let imgSrc = imgMatch[1];
          if (!imgSrc.startsWith('http')) {
            imgSrc = `https://faculty.daffodilvarsity.edu.bd${imgSrc.startsWith('/') ? '' : '/'}${imgSrc}`;
          }
          if (imgSrc.includes('teacher_avatar.jpg') || imgSrc.includes('default')) {
            continue;
          }
          const normalized = normalizeName(teacherName);
          if (!imageMap.has(normalized)) {
            imageMap.set(normalized, imgSrc);
          }
        }
      }
    }

    // Now update faculty in Firebase
    const updates: Record<string, any> = {};
    let updatedCount = 0;

    for (const fac of facultyArray) {
      if (!fac.name) continue;
      const normalized = normalizeName(fac.name);
      const newImage = imageMap.get(normalized);
      
      // If we found a valid image from scrape
      if (newImage && fac.image !== newImage) {
        updates[`${fac.id}/image`] = newImage;
        updatedCount++;
      }
    }

    if (Object.keys(updates).length > 0) {
      await adminDb.ref("faculty").update(updates);
    }
    
    console.log(`Faculty images synced successfully. Updated ${updatedCount} profiles.`);
  } catch (error) {
    console.error("Faculty image sync error:", error);
  }
}

export async function GET(req: Request) {
  const cronCheck = verifyCronRequest(req);
  if (!cronCheck.authorized) {
    return cronCheck.response;
  }
  
  try {
    await Promise.all([syncTransport(), syncFacultyImages()]);
    return NextResponse.json({ success: true, message: "Daily sync completed successfully." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
