import { notFound, redirect } from "next/navigation";
import { getRawNoteById, sanitizeNote, getNotesFromDb, SafeHandNote } from "@/lib/notes";
import { prewarmDriveFile } from "@/lib/drive";
import { findSuggestedQuestionsForNote, SuggestedQuestionsResult } from "@/lib/questionbank";
import HandNoteViewerClient from "./HandNoteViewerClient";
import { buildDynamicOgUrl } from "@/lib/og-banner";
import type { Metadata } from "next";

export const runtime = "nodejs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const note = await getRawNoteById(id);
  if (!note) {
    return {
      title: "Note Not Found | DIU Hand Notes",
    };
  }

  const title = `${note.title} (${note.courseCode}) | DIU Hand Notes`;
  const description = `Read and study ${note.title} for ${note.courseCode} (${note.department}) shared by ${note.uploaderName} at Daffodil International University. Includes clean PDF preview, watermarked study view, and 5-minute commute audio revision on DIUSync.`;
  const canonicalUrl = `https://www.diusync.com/handnotes/note/${note.id}`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "handnote-detail",
    title: note.title,
    highlight: note.courseCode || "Notes",
    description,
    badge: `${note.department || "DIU"} HAND NOTE`,
    path: `/handnotes/note/${note.id}`,
  });

  return {
    title,
    description,
    keywords: [
      note.title,
      `${note.courseCode} notes`,
      `${note.courseCode} hand notes`,
      `${note.department} lecture notes`,
      `DIU ${note.courseCode} exam preparation`,
      'DIU Hand Notes',
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "DIU Sync",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${note.title} (${note.courseCode})`,
        },
      ],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function HandNoteViewerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const noteId = resolvedParams.id;
  if (!noteId) notFound();

  const rawNote = await getRawNoteById(noteId);
  if (!rawNote || rawNote.status === "rejected") {
    notFound();
  }

  // 1. Seamless URL Migration: If user opened an old URL (e.g. note_1793468320893_uvjim),
  // immediately 307 redirect to the new clean 8-character ID!
  if (rawNote.id !== noteId) {
    redirect(`/handnotes/note/${rawNote.id}`);
  }

  // 2. Prewarm the Drive file in server RAM asynchronously so it serves in 0ms!
  if (rawNote.driveFileId) {
    prewarmDriveFile(rawNote.driveFileId).catch(() => {});
  }

  const safeNote = sanitizeNote(rawNote);

  // 3. Related notes for the sidebar
  let relatedNotes: SafeHandNote[] = [];
  try {
    const allNotes = await getNotesFromDb();
    relatedNotes = allNotes
      .filter(
        (n: SafeHandNote) =>
          n.id !== rawNote.id &&
          (n.department === rawNote.department || n.courseCode === rawNote.courseCode)
      )
      .slice(0, 4);

    if (relatedNotes.length === 0) {
      relatedNotes = allNotes.filter((n: SafeHandNote) => n.id !== rawNote.id).slice(0, 3);
    }
  } catch {}

  // 4. Intelligently fetch sample exam questions matching this note
  let sampleQuestions: SuggestedQuestionsResult = { matchedCourse: null, questions: [] };
  try {
    sampleQuestions = await findSuggestedQuestionsForNote({
      department: rawNote.department,
      courseCode: rawNote.courseCode,
      courseTitle: rawNote.courseTitle,
      title: rawNote.title,
    });
  } catch (err) {
    console.error("Error fetching sample questions for note:", err);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LearningResource",
        name: safeNote.title,
        description: `${safeNote.title} (${safeNote.courseCode}) hand note for ${safeNote.department} at Daffodil International University.`,
        educationalLevel: "University",
        learningResourceType: "Hand Notes",
        url: `https://www.diusync.com/handnotes/note/${safeNote.id}`,
        author: {
          "@type": "Person",
          name: safeNote.uploaderName || "DIU Student",
        },
        provider: {
          "@type": "Organization",
          name: "DIU Sync",
          url: "https://www.diusync.com",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://www.diusync.com" },
          { "@type": "ListItem", position: 2, name: "Hand Notes", item: "https://www.diusync.com/handnotes" },
          { "@type": "ListItem", position: 3, name: safeNote.title, item: `https://www.diusync.com/handnotes/note/${safeNote.id}` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HandNoteViewerClient
        note={safeNote}
        noteId={rawNote.id}
        relatedNotes={relatedNotes}
        sampleQuestions={sampleQuestions}
      />
    </>
  );
}
