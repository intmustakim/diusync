"use client";

import { useEffect, useMemo, useState } from "react";
import type { ClassEntry, ExamTerm } from "@/lib/types";

type BbaClassEntry = ClassEntry & { batch: string; section: string };

interface BbaClassPayload {
  directory: Record<string, string[]>;
  classes: BbaClassEntry[];
  semester: string;
}

interface BbaExamPayload {
  directory: Record<string, string[]>;
  exams: BbaClassEntry[];
  examTerm: ExamTerm;
  semester: string;
}

let cachedBbaClass: BbaClassPayload | null = null;
let bbaClassPromise: Promise<BbaClassPayload> | null = null;

let cachedBbaExam: BbaExamPayload | null = null;
let bbaExamPromise: Promise<BbaExamPayload> | null = null;

async function loadBbaClassData(): Promise<BbaClassPayload> {
  if (cachedBbaClass) return cachedBbaClass;
  if (!bbaClassPromise) {
    bbaClassPromise = fetch("/api/bba/routine")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const payload: BbaClassPayload = {
          directory: json?.directory || {},
          classes: Array.isArray(json?.classes) ? json.classes : [],
          semester: String(json?.meta?.semester || ""),
        };
        if (payload.classes.length > 0) {
          cachedBbaClass = payload;
        }
        return payload;
      })
      .catch(() => ({ directory: {}, classes: [], semester: "" }))
      .finally(() => {
        bbaClassPromise = null;
      });
  }
  return bbaClassPromise;
}

async function loadBbaExamData(): Promise<BbaExamPayload> {
  if (cachedBbaExam) return cachedBbaExam;
  if (!bbaExamPromise) {
    bbaExamPromise = fetch("/api/bba/exam-routine")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const payload: BbaExamPayload = {
          directory: json?.directory || {},
          exams: Array.isArray(json?.exams) ? json.exams : [],
          examTerm: json?.examTerm === "mid" ? "mid" : "final",
          semester: String(json?.semester || ""),
        };
        if (payload.exams.length > 0) {
          cachedBbaExam = payload;
        }
        return payload;
      })
      .catch(
        (): BbaExamPayload => ({
          directory: {},
          exams: [],
          examTerm: "final",
          semester: "",
        })
      )
      .finally(() => {
        bbaExamPromise = null;
      });
  }
  return bbaExamPromise;
}

export function useBbaClassDirectory(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  const [data, setData] = useState<BbaClassPayload | null>(() => cachedBbaClass);
  const [loading, setLoading] = useState<boolean>(() => (enabled ? !cachedBbaClass : false));

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    if (cachedBbaClass) {
      setData(cachedBbaClass);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    loadBbaClassData().then((res) => {
      if (!active) return;
      setData(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [enabled]);

  return {
    directory: data?.directory || {},
    classes: data?.classes || [],
    semester: data?.semester || "",
    loading,
  };
}

export function useBbaClassRoutine(
  batch: string,
  sectionKey: string,
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;
  const { directory, classes: allClasses, semester, loading } = useBbaClassDirectory({ enabled });

  const availableSections = useMemo(() => directory[batch] || [], [directory, batch]);

  const classes = useMemo(() => {
    if (!enabled || !batch) return [];
    const normBatch = batch.trim();
    const normSec = sectionKey.trim().toUpperCase();
    return allClasses.filter(
      (c) =>
        c.batch === normBatch &&
        (!normSec || c.section.toUpperCase() === normSec)
    );
  }, [enabled, allClasses, batch, sectionKey]);

  return {
    classes,
    availableSections,
    semester,
    loading,
  };
}

export function useBbaExamDirectory(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  const [data, setData] = useState<BbaExamPayload | null>(() => cachedBbaExam);
  const [loading, setLoading] = useState<boolean>(() => (enabled ? !cachedBbaExam : false));

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    if (cachedBbaExam) {
      setData(cachedBbaExam);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    loadBbaExamData().then((res) => {
      if (!active) return;
      setData(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [enabled]);

  return {
    directory: data?.directory || {},
    exams: data?.exams || [],
    examTerm: data?.examTerm || ("final" as ExamTerm),
    semester: data?.semester || "",
    loading,
  };
}

export function useBbaExamRoutine(
  batch: string,
  sectionKey: string,
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;
  const { directory, exams: allExams, examTerm, semester, loading } = useBbaExamDirectory({
    enabled,
  });

  const availableSections = useMemo(() => directory[batch] || [], [directory, batch]);

  const classes = useMemo(() => {
    if (!enabled || !batch) return [];
    const normBatch = batch.trim();
    const normSec = sectionKey.trim().toUpperCase();
    return allExams.filter(
      (c) =>
        c.batch === normBatch &&
        (!normSec || c.section.toUpperCase() === normSec)
    );
  }, [enabled, allExams, batch, sectionKey]);

  return {
    classes,
    availableSections,
    loading,
    examMeta: {
      examTerm,
      semester,
    },
  };
}
