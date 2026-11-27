"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { QuestionPaperViewer } from "@/components/questionbank/QuestionPaperViewer";
import { QuestionDetail, QuestionSummary } from "@/lib/questionbank";
import { compareQuestionsByRecency } from "@/lib/questionbank-sorting";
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
        const sortedRelated = Array.isArray(data.relatedExams)
          ? [...data.relatedExams].sort(compareQuestionsByRecency)
          : [];
        setRelatedExams(sortedRelated);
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
        <Loader2 className="w-7 h-7 animate-spin text-foreground" />
        <p className="text-xs font-semibold uppercase tracking-wider font-mono">Loading question paper...</p>
      </div>
    );
  }

  if (error || !question) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
        <h2 className="text-2xl font-bold font-display text-foreground mb-2">Question paper not found</h2>
        <p className="text-sm text-muted-foreground mb-6">
          The requested question paper may have been moved or is currently unavailable.
        </p>
        <Link
          href="/questionbank"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-foreground text-background font-semibold text-xs hover:opacity-90 transition-opacity"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Question Bank</span>
        </Link>
      </div>
    );
  }

  return (
    <QuestionPaperViewer
      key={`${question.id}-${initialCopyCode || initialCopy || initialSubmissionId || "default"}`}
      question={question}
      relatedExams={relatedExams}
      initialSubmissionId={initialSubmissionId}
      initialCopy={initialCopy}
      initialCopyCode={initialCopyCode}
    />
  );
}
