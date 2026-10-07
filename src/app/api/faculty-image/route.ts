import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const dept = searchParams.get("dept")?.toLowerCase();
  const name = searchParams.get("name")?.toLowerCase();
  const designation = searchParams.get("designation")?.toLowerCase();
  const facultyId = searchParams.get("facultyId");

  if (!dept || !name) {
    return NextResponse.json({ error: "Department and name are required" }, { status: 400 });
  }

  try {
    // 1. Check Firebase (Always use cached data, auto-fetch runs at 4 AM via cron)
    if (facultyId && adminDb) {
      const dbRef = adminDb.ref(`faculty/${facultyId}`);
      const snapshot = await dbRef.once('value');
      if (snapshot.exists()) {
        const facultyData = snapshot.val();
        const url = facultyData.image;
        
        // If image exists, return it immediately without fetching
        if (url) {
          return NextResponse.json({ url });
        }
      }
    }

    // 2. Fetch from DIU site
    const maxPages = 10;
    const fetchPromises = [];

    for (let i = 0; i < maxPages; i++) {
      const offset = i === 0 ? "" : `/${i * 20}`;
      const url = `https://faculty.daffodilvarsity.edu.bd/teachers/${dept}${offset}`;
      fetchPromises.push(
        fetch(url, { next: { revalidate: 86400 } })
          .then((res) => (res.ok ? res.text() : ""))
          .catch(() => "")
      );
    }

    const pagesHtml = await Promise.all(fetchPromises);
    let foundImageUrl: string | null = null;
    let foundWithoutDesignation: string | null = null;

    const normalizedTargetName = normalizeName(name);

    // Parse HTML pages
    for (const html of pagesHtml) {
      if (!html || foundImageUrl) continue;

      const blocks = html.split('<li class="item');
      for (let i = 1; i < blocks.length; i++) {
        const block = blocks[i];
        
        const nameMatch = block.match(/<a class="fox"[^>]*>([^<]+)<\/a>/i);
        const imgMatch = block.match(/<img[^>]+src="([^"]+)"/i);
        const desigMatch = block.match(/<h4>([^<]+)<\/h4>/i);

        if (nameMatch && imgMatch) {
          const teacherName = nameMatch[1].trim();
          const teacherDesig = desigMatch ? desigMatch[1].trim().replace(/<[^>]*>?/gm, '') : "";
          
          let imgSrc = imgMatch[1];
          if (!imgSrc.startsWith('http')) {
            imgSrc = `https://faculty.daffodilvarsity.edu.bd${imgSrc.startsWith('/') ? '' : '/'}${imgSrc}`;
          }
          
          // Skip placeholder images
          if (imgSrc.includes('teacher_avatar.jpg') || imgSrc.includes('default')) {
             continue;
          }

          if (normalizeName(teacherName) === normalizedTargetName) {
            foundWithoutDesignation = imgSrc;
            if (designation && normalizeName(teacherDesig) === normalizeName(designation)) {
              foundImageUrl = imgSrc;
              break;
            }
          }
        }
      }
    }

    // If exact match not found but name match found, use it
    const finalImageUrl = foundImageUrl || foundWithoutDesignation;

    // 3. Save to Firebase if found
    if (finalImageUrl && facultyId && adminDb) {
      const dbRef = adminDb.ref(`faculty/${facultyId}`);
      await dbRef.update({
        image: finalImageUrl,
        image_last_updated: Date.now()
      });
    }

    return NextResponse.json({ url: finalImageUrl });
  } catch (err: any) {
    console.error("Faculty Image Resolution Error:", err);
    return NextResponse.json({ error: "Failed to resolve image", details: err.message }, { status: 500 });
  }
}

function normalizeName(name: string) {
  let cleaned = name.toLowerCase();
  
  // Remove common prefixes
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

  // Remove all non-alphanumeric characters (spaces, hyphens, dots)
  return cleaned.replace(/[^a-z0-9]/g, "");
}
