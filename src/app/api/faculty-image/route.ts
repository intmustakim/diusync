import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const primaryDept = searchParams.get("dept")?.toLowerCase() || "swe";
  const name = searchParams.get("name") || "";

  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  // Common DIU Departments
  const ALL_DEPTS = [
    "cse", "swe", "mct", "cis", "itm", "rme", 
    "ags", "fisheries", 
    "ice", "te", "eee", "architecture", "ce", 
    "esdm", "pharmacy", "nfe", "ph", "pess", "geb", 
    "english", "law", "jmc", "ds", 
    "finance", "mkt", "thm", "re"
  ];

  // Helper to fetch and search pages for a specific department
  const searchDepartment = async (dept: string, maxPages: number) => {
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

    for (const html of pagesHtml) {
      if (!html) continue;

      const blocks = html.split('<li class="item');
      for (let i = 1; i < blocks.length; i++) {
        const block = blocks[i];
        const imgMatch = block.match(/<img src="([^"]+)"/i);
        const nameMatch = block.match(/<a class="fox"[^>]*>([^<]+)<\/a>/i);

        if (imgMatch && nameMatch) {
          let imgSrc = imgMatch[1];
          const teacherName = nameMatch[1];

          // Robust token-based matching
          const targetTokens = getTokens(name);
          const teacherTokens = getTokens(teacherName);
          
          let overlap = 0;
          for (const t of targetTokens) {
            if (teacherTokens.includes(t)) overlap++;
          }
          
          const required = Math.min(2, Math.max(1, Math.min(targetTokens.length, teacherTokens.length)));
          const nameMatches = overlap >= required;

          if (nameMatches) {
            if (!imgSrc.startsWith("http")) {
              imgSrc = `https://faculty.daffodilvarsity.edu.bd${imgSrc.startsWith("/") ? "" : "/"}${imgSrc}`;
            }

            if (imgSrc.includes("pic.jpg") || imgSrc.includes("default")) {
              return { found: true, noPhoto: true };
            }

            return { found: true, imgSrc };
          }
        }
      }
    }
    return { found: false };
  };

  // 1. Search the primary department (deep: up to 15 pages)
  let result = await searchDepartment(primaryDept, 15);

  // 2. If not found, execute Deep API Search across all other departments
  if (!result.found) {
    const fallbackDepts = ALL_DEPTS.filter(d => d !== primaryDept);
    
    // We run the fallback search concurrently across all departments
    // Capped at 8 pages each to avoid memory bloat, but cached!
    const fallbackPromises = fallbackDepts.map(dept => searchDepartment(dept, 8));
    
    // We use Promise.all and check if any of them found a match
    const fallbackResults = await Promise.all(fallbackPromises);
    for (const res of fallbackResults) {
      if (res.found) {
        result = res;
        break;
      }
    }
  }

  if (result.found) {
    if (result.noPhoto) {
      return NextResponse.json({ error: "Faculty has no uploaded photo" }, { status: 404 });
    }
    return NextResponse.redirect(result.imgSrc!, {
      status: 302,
      headers: {
        "Cache-Control": "public, max-age=604800, immutable",
      },
    });
  }

  return NextResponse.json({ error: "Teacher not found in any department" }, { status: 404 });
}

function getTokens(name: string) {
  const cleaned = name.toLowerCase();
  const words = cleaned.split(/[^a-z]+/);
  const skip = new Set(["dr", "prof", "professor", "md", "mr", "mrs", "ms", "mst", "engr", "phd"]);
  
  return words.filter(w => w.length > 0 && !skip.has(w));
}
