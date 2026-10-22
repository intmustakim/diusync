"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { QuestionPaperViewer } from "@/components/questionbank/QuestionPaperViewer";
import { QuestionDetail, QuestionSummary } from "@/lib/questionbank";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function QuestionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSubmissionId = searchParams.get("submission")
    ? parseInt(searchParams.get("submission")!, 10)
    : undefined;
  const copyQuery = searchParams.get("copy") || undefined;
  const initialCopy = copyQuery && /^\d+$/.test(copyQuery)
    ? parseInt(copyQuery, 10)
    : undefined;
  const initialCopyCode = copyQuery && !/^\d+$/.test(copyQuery)
    ? copyQuery
    : undefined;

  const [question, setQuestion] = useState<QuestionDetail | null>(null);
  const [relatedExams, setRelatedExams] = useState<QuestionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/questionbank/questions/${id}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Question paper not found");
        }
        return res.json();
      })
      .then((data) => {
        setQuestion(data.question);
        setRelatedExams(data.relatedExams || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error loading question paper:", err);
        setError(err.message || "Failed to load question paper");
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm font-semibold">Loading question paper...</p>
      </div>
    );
  }

  if (error || !question) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
        <h2 className="text-2xl font-bold text-foreground mb-2">Question paper not found</h2>
        <p className="text-sm text-muted-foreground mb-6">
          The requested question paper may have been moved or is currently unavailable.
        </p>
        <Link
          href="/questionbank"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Question Bank</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-sans antialiased text-foreground">
      <QuestionPaperViewer
        question={question}
        relatedExams={relatedExams}
        initialSubmissionId={initialSubmissionId}
        initialCopy={initialCopy}
        initialCopyCode={initialCopyCode}
      />
    </div>
  );
}
