import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const dept = searchParams.get("dept")?.toLowerCase();

  if (!dept) {
    return NextResponse.json({ error: "Department is required" }, { status: 400 });
  }

  const maxPages = 15; // Covers up to 300 teachers per department
  const fetchPromises = [];

  for (let i = 0; i < maxPages; i++) {
    const offset = i === 0 ? "" : `/${i * 20}`;
    const url = `https://faculty.daffodilvarsity.edu.bd/teachers/${dept}${offset}`;
    fetchPromises.push(
      fetch(url, { next: { revalidate: 86400 } }) // Cache DIU HTML for 24 hours
        .then((res) => (res.ok ? res.text() : ""))
        .catch(() => "")
    );
  }

  const pagesHtml = await Promise.all(fetchPromises);
  const faculties: { name: string; designation: string, normalizedName: string }[] = [];

  for (const html of pagesHtml) {
    if (!html) continue;

    // Split HTML into individual teacher blocks
    const blocks = html.split('<li class="item');
    for (let i = 1; i < blocks.length; i++) {
      const block = blocks[i];
      const nameMatch = block.match(/<a class="fox"[^>]*>([^<]+)<\/a>/i);
      const desigMatch = block.match(/<h4>([^<]+)<\/h4>/i);

      if (nameMatch) {
        const teacherName = nameMatch[1].trim();
        let teacherDesig = desigMatch ? desigMatch[1].trim() : "";
        
        // Sometimes designation has extra tags or whitespace
        teacherDesig = teacherDesig.replace(/<[^>]*>?/gm, '').trim();

        if (teacherName && teacherDesig) {
          faculties.push({
            name: teacherName,
            designation: teacherDesig,
            normalizedName: normalizeName(teacherName)
          });
        }
      }
    }
  }

  return NextResponse.json({ faculties });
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
