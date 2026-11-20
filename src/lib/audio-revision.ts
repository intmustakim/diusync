/**
 * DIUSync Commute Audio Revision Engine
 * Generates structured, high-yield audio revision scripts & chapters
 * for Daffodil International University Question Papers & Hand Notes.
 * Designed for students commuting on the university bus or walking to campus.
 * Supports Bilingual Audio (English & Bangla/Banglish) and Exam Cheat-Sheets.
 */

export interface AudioRevisionChapter {
  id: string;
  chapterNumber: number;
  title: string;
  titleBn?: string;
  durationSeconds: number;
  durationLabel: string;
  spokenScript: string;
  spokenScriptBn?: string;
  transcriptHtml?: string;
  keyPoints?: string[];
  keyPointsBn?: string[];
  keyFormula?: string;
  relatedQuestionNum?: string;
}

export interface CheatSheetFormula {
  name: string;
  formula: string;
  note: string;
}

export interface ExamCheatSheet {
  goldenRules: string[];
  keyFormulas: CheatSheetFormula[];
  timeStrategy: Array<{ task: string; allocation: string }>;
  commonMistakes: string[];
}

export interface AudioRevisionPayload {
  id: string;
  title: string;
  subtitle: string;
  courseCode: string;
  courseTitle: string;
  department: string;
  examType: string;
  totalDurationSeconds: number;
  totalDurationLabel: string;
  chapters: AudioRevisionChapter[];
  cheatSheet: ExamCheatSheet;
}

function cleanMathForSpeech(text: string): string {
  if (!text) return "";
  return text
    // Replace LaTeX symbols with spoken equivalents
    .replace(/\$(.*?)\$/g, (_, math) => {
      return math
        .replace(/\\times/g, " multiplied by ")
        .replace(/\\cdot/g, " times ")
        .replace(/\\le|\\leq/g, " is less than or equal to ")
        .replace(/\\ge|\\geq/g, " is greater than or equal to ")
        .replace(/\\neq/g, " is not equal to ")
        .replace(/\\in/g, " belongs to ")
        .replace(/\\notin/g, " does not belong to ")
        .replace(/\\subset/g, " is a subset of ")
        .replace(/\\cap/g, " intersection ")
        .replace(/\\cup/g, " union ")
        .replace(/\\forall/g, " for all ")
        .replace(/\\exists/g, " there exists ")
        .replace(/\\dots|\\cdots/g, " and so on ")
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, " $1 divided by $2 ")
        .replace(/\^\{?(\d+)\}?/g, " to the power $1 ")
        .replace(/_\{?(\d+)\}?/g, " sub $1 ")
        .replace(/\\sum/g, " summation ")
        .replace(/\\int/g, " integral ")
        .replace(/[{}]/g, "")
        .replace(/\\/g, "");
    })
    .replace(/\[\d+\]/g, "") // Remove marks like [5]
    .replace(/\[CO\d+\]/g, "") // Remove course outcomes like [CO2]
    .replace(/\[Figure:[^\]]+\]/gi, " (See diagram on sheet) ")
    .replace(/\[Diagram:[^\]]+\]/gi, " (See diagram on sheet) ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Generates an audio revision payload for a Question Bank item
 */
export function generateQuestionBankAudioRevision(params: {
  id: string | number;
  courseName?: string;
  courseCode?: string;
  examType?: string;
  semester?: string;
  department?: string;
  rawText?: string;
  questions?: Array<{ num: string; text: string; marks?: string | number }>;
}): AudioRevisionPayload {
  const {
    id,
    courseName = "Course Examination",
    courseCode = "DIU",
    examType = "Final Examination",
    semester = "Current Semester",
    department = "CSE",
    questions = [],
  } = params;

  const chapters: AudioRevisionChapter[] = [];
  const detectedFormulas: CheatSheetFormula[] = [];
  const goldenRules: string[] = [
    "Write the primary formula or theorem statement first to secure partial credit.",
    "Draw clear, labeled diagrams before beginning multi-step calculations.",
    "Show intermediate algebraic simplifications; never jump directly to the final result.",
    "Manage time strictly: allocate roughly 1.5 minutes per exam mark.",
  ];
  const commonMistakes: string[] = [
    "Skipping the base step (n = 1) in induction proofs.",
    "Forgetting to verify the degree sequence before testing graph isomorphism.",
    "Omitting units or edge-case constraints in numerical questions.",
    "Spending more than 25 minutes on a single question early in the exam.",
  ];

  // Chapter 1: Introduction & Mindset Warmup
  chapters.push({
    id: "ch-intro",
    chapterNumber: 1,
    title: "Exam Overview & Mindset",
    titleBn: "পরীক্ষার প্রস্তুতি ও মাইন্ডসেট",
    durationSeconds: 35,
    durationLabel: "35s",
    spokenScript: `Welcome to DIUSync Commute Revision for ${courseName}, ${examType}. Put your headphones on, take a deep breath, and relax your shoulders. Over the next four to five minutes, we will walk through the highest-probability questions, golden rules, and key steps you need to score full marks in this exam. Let's begin.`,
    spokenScriptBn: `ডিআইইউ সিঙ্ক ৫ মিনিটের অডিও রিভিশনে তোমাকে স্বাগতম। আজকে আমরা ${courseName}-এর ${examType} পরীক্ষার সবচেয়ে গুরুত্বপূর্ণ প্রশ্ন ও শর্টকাটগুলো রিভিউ করব। বাসে যেতে যেতে কানে হেডফোন লাগিয়ে রিল্যাক্স করো। চলো ধাপে ধাপে শুরু করা যাক।`,
    keyPoints: [
      `Course: ${courseCode} – ${courseName}`,
      `Exam: ${examType} (${semester})`,
      "Review the question order and answer sequentially",
    ],
    keyPointsBn: [
      `কোর্স: ${courseCode} – ${courseName}`,
      `টার্ম: ${examType} (${semester})`,
      "সিরিয়াল বজায় রেখে প্রতিটি প্রশ্নের উত্তর প্রদান করো",
    ],
  });

  // If parsed questions exist, break them down into focused audio chapters
  if (questions.length > 0) {
    const groupedMap = new Map<string, Array<{ num: string; text: string; marks?: string | number }>>();
    for (const q of questions) {
      const mainDigit = q.num.replace(/[^0-9]/g, "") || "1";
      if (!groupedMap.has(mainDigit)) {
        groupedMap.set(mainDigit, []);
      }
      groupedMap.get(mainDigit)!.push(q);
    }

    let chIndex = 2;
    for (const [mainNum, subList] of groupedMap.entries()) {
      const cleanTexts = subList.map((item) => {
        const clean = cleanMathForSpeech(item.text);
        return `Subpart ${item.num}: ${clean}`;
      });

      const combinedPrompt = cleanTexts.join(". ");
      let strategyTip = "";
      let strategyTipBn = "";

      // Intelligent subject-specific heuristics & formula extraction
      if (/isomorphic/i.test(combinedPrompt)) {
        strategyTip = "Quick tip for Graph Isomorphism: Count vertices, count edges, and verify the degree sequence. If degree frequencies differ, state that they cannot be isomorphic immediately.";
        strategyTipBn = "গ্রাফ আইসোমরফিজমে প্রথমে ভার্টেক্স ও এজ সংখ্যা গুনে নাও। ডিগ্রি সিকোয়েন্স না মিললে সরাসরি বলে দাও আইসোমরফিক নয়। মিললে বাইজেকশন ম্যাপিং টেবিল তৈরি করো।";
        detectedFormulas.push({
          name: "Graph Isomorphism Checklist",
          formula: "|V1| = |V2|, |E1| = |E2|, Degree Sequences Match, Subgraphs Match",
          note: "Necessary but not always sufficient; construct explicit vertex mapping bijection f: V1 -> V2.",
        });
      } else if (/prim|kruskal|mst/i.test(combinedPrompt)) {
        strategyTip = "For Minimum Spanning Tree: Always list the exact order in which edges are added to the tree. Remember to calculate and state the final total tree weight at the end.";
        strategyTipBn = "মিনিমাম স্প্যানিং ট্রির ক্ষেত্রে এজগুলো যোগ করার ক্রম এবং ফাইনাল টোটাল ওয়েট পরিষ্কারভাবে লিখে শেষ করো।";
        detectedFormulas.push({
          name: "MST Edge Count",
          formula: "Total Edges in MST = |V| - 1",
          note: "Never form any cycles. List edge weights explicitly in ascending selection order.",
        });
      } else if (/bipartite/i.test(combinedPrompt)) {
        strategyTip = "For Bipartite Graphs: A graph is bipartite if and only if it contains no odd-length cycles. If you find a triangle with 3 vertices, it cannot be bipartite.";
        strategyTipBn = "বাইপার্টাইট গ্রাফের গোল্ডেন রুল: কোনো বিজোড় দৈর্ঘ্যের সাইকেল থাকতে পারবে না। ৩-ভার্টেক্সের ট্রায়াঙ্গল সাইকেল থাকলে তা সরাসরি নন-বাইপার্টাইট।";
        detectedFormulas.push({
          name: "Bipartite Criterion",
          formula: "Graph G is bipartite <=> G contains NO odd cycles",
          note: "2-colorability check: Alternate colors on BFS traversal. If a back-edge connects same color, not bipartite.",
        });
      } else if (/euler|hamilton/i.test(combinedPrompt)) {
        strategyTip = "Eulerian circuits require all vertices to have an even degree. Hamiltonian cycles must visit every single vertex exactly once.";
        strategyTipBn = "অয়লারিয়ান সার্কিটে সব ভার্টেক্সের ডিগ্রি জোড় হতে হবে। হ্যামিল্টনিয়ান সাইকেলে প্রতি ভার্টেক্সে ঠিক একবার যেতে হবে।";
        detectedFormulas.push({
          name: "Euler Circuit Theorem",
          formula: "Euler Circuit exists <=> Graph is connected & deg(v) is EVEN for all v in V",
          note: "Euler path requires exactly 0 or 2 odd-degree vertices.",
        });
      } else if (/relation|reflexive|symmetric|transitive/i.test(combinedPrompt)) {
        strategyTip = "Remember: Reflexive requires all diagonal pairs like x,x. Symmetric means if x,y exists, then y,x must exist. Transitive means if x,y and y,z exist, then x,z must exist.";
        strategyTipBn = "রিলেশনে মনে রাখবে: রিফ্লেক্সিভের জন্য সব ডায়াগোনাল পেয়ার (x,x) থাকতে হবে। সিমেট্রিকে (x,y) থাকলে (y,x) থাকতে হবে। ট্রানজিটিভে (x,y) ও (y,z) থাকলে (x,z) থাকতে হবে।";
        detectedFormulas.push({
          name: "Equivalence Relation Axioms",
          formula: "R is an Equivalence Relation <=> Reflexive & Symmetric & Transitive",
          note: "Partial order requires Reflexive, Antisymmetric (aRb and bRa => a=b), and Transitive.",
        });
      } else if (/induction/i.test(combinedPrompt)) {
        strategyTip = "For Mathematical Induction: Write down the Base Step clearly for n equals 1, state the Induction Hypothesis for n equals k, and show the algebraic deduction for k plus 1.";
        strategyTipBn = "গাণিতিক আরোহ পদ্ধতিতে n = 1 এর বেস স্টেপ লেখো, n = k এর হাইপোথিসিস ধরো এবং n = k + 1 এর জন্য বীজগাণিতিক প্রমাণ সুন্দরভাবে উপস্থাপন করো।";
        detectedFormulas.push({
          name: "Principle of Mathematical Induction",
          formula: "P(1) is True & [P(k) is True => P(k+1) is True] => P(n) is True for all n >= 1",
          note: "Always clearly write the three headings: Base Step, Induction Hypothesis, and Inductive Step.",
        });
      } else if (/dijkstra/i.test(combinedPrompt)) {
        strategyTip = "For Dijkstra's algorithm: Maintain the distance table step-by-step showing permanent and temporary labels at each visited node.";
        strategyTipBn = "ডিজকস্ট্রা অ্যালগরিদমে টেবিল আকারে প্রতিটি স্টেপে নোড ভিজিট এবং ডিসট্যান্স আপডেট সুন্দরভাবে দেখাও।";
        detectedFormulas.push({
          name: "Dijkstra Relaxation Step",
          formula: "if (dist[u] + weight(u, v) < dist[v]) { dist[v] = dist[u] + weight(u, v); parent[v] = u; }",
          note: "Applies only to non-negative edge weights. Show visited set S and unvisited min distance table.",
        });
      } else {
        strategyTip = "Read all constraints carefully. Write the main formula first before substituting values to secure partial marking.";
        strategyTipBn = "প্রশ্নের শর্তগুলো সাবধানে পড়ো। মান বসানোর আগেই মূল সূত্রটি লিখে ফেললে স্টেপ মার্ক নিশ্চিত থাকবে।";
      }

      const scriptEn = `Question ${mainNum}. In this section: ${combinedPrompt}. ${strategyTip}`;
      const scriptBn = `কোশ্চেন ${mainNum}। এই অংশে রয়েছে: ${cleanTexts.slice(0, 2).join(". ")}। গুরুত্বপূর্ণ টিপস হলো: ${strategyTipBn}। স্টেপ বাই স্টেপ হিসাব উপস্থাপন করো।`;
      const wordCount = scriptEn.split(/\s+/).length;
      const durationSecs = Math.max(30, Math.round((wordCount / 140) * 60));

      chapters.push({
        id: `ch-q${mainNum}`,
        chapterNumber: chIndex++,
        title: `Question ${mainNum} Breakdown`,
        titleBn: `কোশ্চেন ${mainNum} বিশ্লেষণ ও গাইড`,
        durationSeconds: durationSecs,
        durationLabel: `${durationSecs}s`,
        spokenScript: scriptEn,
        spokenScriptBn: scriptBn,
        keyPoints: subList.map((s) => `${s.num}: ${cleanMathForSpeech(s.text).slice(0, 80)}...`),
        keyPointsBn: subList.map((s) => `পার্ট ${s.num}: ${cleanMathForSpeech(s.text).slice(0, 70)}...`),
        relatedQuestionNum: mainNum,
      });
    }
  } else {
    // Generic high-yield chapters if no questions parsed
    chapters.push(
      {
        id: "ch-foundations",
        chapterNumber: 2,
        title: "Core Concepts & Formulas",
        titleBn: "মূল ধারণা ও সূত্রাবলী",
        durationSeconds: 65,
        durationLabel: "1m 5s",
        spokenScript: `For ${courseName}, always start by securing marks on theoretical definitions and fundamental formulas. Be prepared to state formal definitions, draw clean diagrams, and explain your reasoning clearly. Faculty members give high partial credit when your initial formula and definitions are written out explicitly.`,
        spokenScriptBn: `${courseName} পরীক্ষায় থিওরিটিক্যাল ডেফিনিশন ও প্রাথমিক সূত্রগুলোতে আগে ফুল মার্কস নিশ্চিত করো। স্পষ্ট চিত্র আঁকা এবং যুক্তিসহ উত্তর লিখলে স্যাররা সর্বোচ্চ পার্শিয়াল ক্রেডিট দিয়ে থাকেন।`,
        keyPoints: [
          "State primary formulas and boundary conditions first",
          "Include labeled diagrams where applicable",
        ],
        keyPointsBn: [
          "আগে মূল সূত্র ও প্রাথমিক শর্তাবলী লিখে নাও",
          "প্রয়োজনীয় ক্ষেত্রে পরিষ্কার ও লেবেলযুক্ত চিত্র আঁকো",
        ],
      },
      {
        id: "ch-problem-solving",
        chapterNumber: 3,
        title: "Analytical Problem Solving",
        titleBn: "সমস্যা সমাধান ও বিশ্লেষণ",
        durationSeconds: 70,
        durationLabel: "1m 10s",
        spokenScript: `When tackling numerical or algorithmic problems, show each intermediate step. Do not skip straight to the answer. If you get stuck on a difficult question, move forward to the next one to maximize your time, and return to it later. Double-check your final units and edge cases.`,
        spokenScriptBn: `অ্যালগরিদম বা গাণিতিক সমাধানে প্রতিটি মধ্যবর্তী স্টেপ দেখাবে। সরাসরি চূড়ান্ত উত্তরে লাফ দেবে না। কোনো কঠিন প্রশ্নে আটকে গেলে সময় নষ্ট না করে পরের প্রশ্নে চলে যাও এবং শেষে ফিরে আসো।`,
        keyPoints: [
          "Never skip intermediate calculation steps",
          "Verify units and edge-case boundary conditions",
        ],
        keyPointsBn: [
          "কখনোই ক্যালকুলেশনের মাঝের ধাপ বাদ দেবে না",
          "একক ও বিশেষ প্রান্তিক শর্তাবলী সতর্কভাবে পরীক্ষা করো",
        ],
      }
    );
  }

  // Final Chapter: Exam Strategy & Good Luck
  chapters.push({
    id: "ch-conclusion",
    chapterNumber: chapters.length + 1,
    title: "Time Management & Final Wrapup",
    titleBn: "টাইম ম্যানেজমেন্ট ও শুভকামনা",
    durationSeconds: 30,
    durationLabel: "30s",
    spokenScript: `And that wraps up our commute audio revision for ${courseName}. Manage your exam time well, keep your handwriting clean, and maintain your confidence. You are fully prepared for this. Best of luck from DIUSync!`,
    spokenScriptBn: `এই ছিল ${courseName} পরীক্ষার কুইক অডিও রিভিশন। পরীক্ষায় সময় ভাগ করে লিখবে, খাতার মার্জিন ও লেখা পরিচ্ছন্ন রাখবে। আত্মবিশ্বাস নিয়ে পরীক্ষা দাও। ডিআইইউ সিঙ্কের পক্ষ থেকে তোমার জন্য রইল অনেক শুভকামনা!`,
    keyPoints: [
      "Allocate 20-25 minutes per question",
      "Reserve the last 5 minutes for proofreading",
    ],
    keyPointsBn: [
      "প্রতিটি বড় প্রশ্নের জন্য ২০-২৫ মিনিট বরাদ্দ রাখো",
      "পরীক্ষার শেষ ৫ মিনিট রিভিশন ও রোল-রেজিস্ট্রেশন চেকের জন্য রাখো",
    ],
  });

  const totalSeconds = chapters.reduce((sum, ch) => sum + ch.durationSeconds, 0);
  const totalMins = Math.floor(totalSeconds / 60);
  const remSecs = totalSeconds % 60;

  // Add default core formula if none detected
  if (detectedFormulas.length === 0) {
    detectedFormulas.push(
      {
        name: "General Scoring Blueprint",
        formula: "Marks = Theoretical Definition (20%) + Correct Steps (50%) + Final Answer & Units (30%)",
        note: "Faculty award maximum partial marks for cleanly structured derivation steps.",
      },
      {
        name: "Time Budget Per 10-Mark Question",
        formula: "10 Marks ~ 22-25 Minutes",
        note: "Never get stuck on one subpart for more than 10 minutes. Flag and revisit.",
      }
    );
  }

  const cheatSheet: ExamCheatSheet = {
    goldenRules,
    keyFormulas: detectedFormulas,
    timeStrategy: [
      { task: "Reading & Question Selection", allocation: "5 mins" },
      { task: "Solving Selected Questions (4-5 sets)", allocation: "1 hour 45 mins" },
      { task: "Final Proofreading & Equation Check", allocation: "10 mins" },
    ],
    commonMistakes,
  };

  return {
    id: `ar-q-${id}`,
    title: `${courseName} – Audio Revision`,
    subtitle: `${courseCode} · ${examType} · 5-Min Commute Podcast`,
    courseCode,
    courseTitle: courseName,
    department,
    examType,
    totalDurationSeconds: totalSeconds,
    totalDurationLabel: `${totalMins}m ${remSecs > 0 ? `${remSecs}s` : ""}`,
    chapters,
    cheatSheet,
  };
}

/**
 * Generates an audio revision payload for a Hand Note
 */
export function generateHandNoteAudioRevision(params: {
  id: string;
  title: string;
  courseCode: string;
  department: string;
  uploaderName?: string;
  topic?: string;
  description?: string;
}): AudioRevisionPayload {
  const { id, title, courseCode, department, uploaderName = "a fellow student", topic, description } = params;

  const chapters: AudioRevisionChapter[] = [
    {
      id: "ch-hn-1",
      chapterNumber: 1,
      title: "Hand Note Overview",
      titleBn: "হ্যান্ডনোটের মূল ওভারভিউ",
      durationSeconds: 35,
      durationLabel: "35s",
      spokenScript: `Welcome to DIUSync Commute Revision for ${title}, course code ${courseCode}, Department of ${department}. This study material was shared by ${uploaderName}. Put on your headphones and let's review the essential takeaways from this note.`,
      spokenScriptBn: `ডিআইইউ সিঙ্ক কুইক রিভিশনে স্বাগতম। আজকে আমরা ${title} হ্যান্ডনোটের গুরুত্বপূর্ণ পয়েন্টগুলো রিভিশন দেব। এই হ্যান্ডনোটটি শেয়ার করেছেন ${uploaderName}। কানে হেডফোন লাগিয়ে মনোযোগ দিয়ে শোনো।`,
      keyPoints: [`Title: ${title}`, `Course: ${courseCode} (${department})`],
      keyPointsBn: [`শিরোনাম: ${title}`, `কোর্স: ${courseCode} (${department})`],
    },
    {
      id: "ch-hn-2",
      chapterNumber: 2,
      title: "Core Topic Insights",
      titleBn: "গুরুত্বপূর্ণ টপিক ও শর্টকাটস",
      durationSeconds: 75,
      durationLabel: "1m 15s",
      spokenScript: topic || description
        ? `In this note, the primary focus is on ${topic || title}. ${description || "Be sure to review all worked examples and the key formulas outlined in the notes."} Pay special attention to any underlined formulas or bulleted lists, as these represent the concepts that frequently appear in midterm and final examinations.`
        : `This note covers the essential principles of ${title}. When studying these pages, pay special attention to the step-by-step examples and mathematical derivations. Remember to memorize the initial conditions and domain restrictions, which are common areas where students lose marks.`,
      spokenScriptBn: `এই হ্যান্ডনোটে বিশেষ জোর দেওয়া হয়েছে ${topic || title}-এর উপর। পৃষ্ঠার প্রতিটি আন্ডারলাইন করা সূত্র এবং উদাহরণ ভালো করে দেখে নাও। মিডটার্ম ও ফাইনালে এই কনসেপ্টগুলো থেকেই সবচেয়ে বেশি প্রশ্ন কমন আসে।`,
      keyPoints: [
        "Focus on underlined derivations and bullet points",
        "Review worked examples and formula edge cases",
      ],
      keyPointsBn: [
        "আন্ডারলাইন করা সূত্র ও পয়েন্টগুলোতে বাড়তি নজর দাও",
        "হাতে করা উদাহরণ ও ক্যালকুলেশনের ধাপগুলো রিভাইজ করো",
      ],
    },
    {
      id: "ch-hn-3",
      chapterNumber: 3,
      title: "Exam Application & Review",
      titleBn: "পরীক্ষায় প্রয়োগ ও প্রস্তুতি",
      durationSeconds: 45,
      durationLabel: "45s",
      spokenScript: `To make the most of this note, try explaining each example to yourself without looking at the paper. Review the sample questions linked on this page in DIUSync to see how these exact concepts were tested in past exams. Have a great study session and stay focused!`,
      spokenScriptBn: `এই নোটটি পড়ার সেরা উপায় হলো খাতা না দেখে প্রতিটি সমস্যা নিজে নিজে মুখে মুখে ব্যাখা করা। ডিআইইউ সিঙ্কের প্রিভিয়াস ইয়ারের প্রশ্নগুলোর সাথে মিলিয়ে দেখো। তোমার পড়াশোনা আরও সফল হোক!`,
      keyPoints: [
        "Test yourself with the linked sample exam questions",
        "Practice rewriting the derivations without looking",
      ],
      keyPointsBn: [
        "ডিআইইউ সিঙ্কের পূর্ববর্তী পরীক্ষার প্রশ্নের সাথে মেলাও",
        "না দেখে সূত্রগুলো একবার খাতায় লেখার চেষ্টা করো",
      ],
    },
  ];

  const totalSeconds = chapters.reduce((sum, ch) => sum + ch.durationSeconds, 0);
  const totalMins = Math.floor(totalSeconds / 60);
  const remSecs = totalSeconds % 60;

  const cheatSheet: ExamCheatSheet = {
    goldenRules: [
      "Review starred or highlighted margin notes first.",
      "Understand the logical flow of derivations instead of rote memorization.",
      "Practice solving at least one complete past question based on this topic.",
    ],
    keyFormulas: [
      {
        name: "Active Recall Principle",
        formula: "Retention Rate = Self-Testing (80%) vs Passive Reading (20%)",
        note: "Cover the solution and attempt solving each problem on scratch paper.",
      },
      {
        name: "Handwritten Notes Strategy",
        formula: "Focus on Derivations + Boundary Values + Special Edge Cases",
        note: "Faculty prioritize student demonstration of foundational principles.",
      },
    ],
    timeStrategy: [
      { task: "Quick Skim of Key Headings", allocation: "10 mins" },
      { task: "Deep Dive into Worked Examples", allocation: "30 mins" },
      { task: "Self-Quiz & Formula Memorization", allocation: "15 mins" },
    ],
    commonMistakes: [
      "Assuming understanding by simply looking at solved examples without recalculating.",
      "Ignoring initial conditions or domain limits.",
    ],
  };

  return {
    id: `ar-note-${id}`,
    title: `${title} – Audio Revision`,
    subtitle: `${courseCode} · ${department} · 3-Min Commute Podcast`,
    courseCode,
    courseTitle: title,
    department,
    examType: "Study Material",
    totalDurationSeconds: totalSeconds,
    totalDurationLabel: `${totalMins}m ${remSecs > 0 ? `${remSecs}s` : ""}`,
    chapters,
    cheatSheet,
  };
}
