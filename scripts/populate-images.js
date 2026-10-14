const fs = require('fs');

const DATABASE_URL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://diusyncs-default-rtdb.firebaseio.com";

function normalizeName(name) {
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

async function fetchImageForFaculty(facultyId, dept, name, designation) {
  try {
    const maxPages = 10;
    const fetchPromises = [];

    for (let i = 0; i < maxPages; i++) {
      const offset = i === 0 ? "" : `/${i * 20}`;
      const url = `https://faculty.daffodilvarsity.edu.bd/teachers/${dept}${offset}`;
      fetchPromises.push(
        fetch(url)
          .then((res) => (res.ok ? res.text() : ""))
          .catch(() => "")
      );
    }

    const pagesHtml = await Promise.all(fetchPromises);
    let foundImageUrl = null;
    let foundWithoutDesignation = null;

    const normalizedTargetName = normalizeName(name);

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
          let teacherDesig = desigMatch ? desigMatch[1].trim().replace(/<[^>]*>?/gm, '') : "";
          
          let imgSrc = imgMatch[1];
          if (!imgSrc.startsWith('http')) {
            imgSrc = `https://faculty.daffodilvarsity.edu.bd${imgSrc.startsWith('/') ? '' : '/'}${imgSrc}`;
          }
          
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

    const finalImageUrl = foundImageUrl || foundWithoutDesignation;

    if (finalImageUrl) {
      console.log(`Found image for ${name} (${dept}): ${finalImageUrl}`);
      await fetch(`${DATABASE_URL}/faculty/${facultyId}/image.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalImageUrl)
      });
      return true;
    } else {
       console.log(`Could not find image for ${name} (${dept})`);
       return false;
    }
  } catch (err) {
    console.error(`Error resolving image for ${name}:`, err.message);
    return false;
  }
}

async function run() {
  console.log("Starting faculty image sync...");
  
  const res = await fetch(`${DATABASE_URL}/faculty.json`);
  if (!res.ok) {
    console.log("Failed to fetch faculty data from Firebase.");
    process.exit(1);
  }
  
  const facultyData = await res.json();
  
  if (!facultyData) {
    console.log("No faculty data found in Firebase.");
    process.exit(0);
  }

  const facultyKeys = Object.keys(facultyData);
  let updatedCount = 0;

  for (const key of facultyKeys) {
    const faculty = facultyData[key];
    if (faculty.image) {
      // console.log(`Skipping ${faculty.name} - already has image`);
      continue;
    }
    
    if (!faculty.department || !faculty.name) {
       console.log(`Skipping ${faculty.initial} - missing dept or name`);
       continue;
    }

    const success = await fetchImageForFaculty(key, faculty.department, faculty.name, faculty.designation);
    if (success) {
      updatedCount++;
    }
    
    // Add small delay to not hammer the server
    await new Promise(r => setTimeout(r, 500));
  }

  console.log(`Sync complete. Updated ${updatedCount} images.`);
  process.exit(0);
}

run();
