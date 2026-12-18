"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Target,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { useTrackVisit } from "@/lib/analytics";

const DIU_GRADES = [
  { grade: "A+", gp: 4.0, min: 80 },
  { grade: "A", gp: 3.75, min: 75 },
  { grade: "A-", gp: 3.5, min: 70 },
  { grade: "B+", gp: 3.25, min: 65 },
  { grade: "B", gp: 3.0, min: 60 },
  { grade: "B-", gp: 2.75, min: 55 },
  { grade: "C+", gp: 2.5, min: 50 },
  { grade: "C", gp: 2.25, min: 45 },
  { grade: "D", gp: 2.0, min: 40 },
] as const;

export default function GradePredictorPage() {
  useTrackVisit();

  const [tab, setTab] = useState<"target" | "retake">("target");
  const [courseType, setCourseType] = useState<"theory" | "lab">("theory");

  // Theory: 7 + 15 + 13 + 25 = 60 pre-final; Lab: 10 + 25 + 25 = 60 pre-final
  const [attendance, setAttendance] = useState(6);
  const [quizOrPerf, setQuizOrPerf] = useState(12);
  const [assignOrMidLab, setAssignOrMidLab] = useState(10);
  const [midterm, setMidterm] = useState(18);

  // Retake simulator states
  const [currentCgpa, setCurrentCgpa] = useState(3.15);
  const [completedCredits, setCompletedCredits] = useState(60);
  const [retakeCourseCredits, setRetakeCourseCredits] = useState(3);
  const [oldGradeGp, setOldGradeGp] = useState(2.0); // D
  const [newGradeGp, setNewGradeGp] = useState(3.75); // A

  const handleCourseTypeSwitch = (nextType: "theory" | "lab") => {
    setCourseType(nextType);
    if (nextType === "theory") {
      setAttendance(6);
      setQuizOrPerf(12);
      setAssignOrMidLab(10);
      setMidterm(18);
    } else {
      setAttendance(9);
      setQuizOrPerf(20);
      setAssignOrMidLab(20);
      setMidterm(0);
    }
  };

  const preFinalTotal = useMemo(() => {
    if (courseType === "theory") {
      return (
        Math.min(7, Math.max(0, attendance)) +
        Math.min(15, Math.max(0, quizOrPerf)) +
        Math.min(13, Math.max(0, assignOrMidLab)) +
        Math.min(25, Math.max(0, midterm))
      );
    }
    return (
      Math.min(10, Math.max(0, attendance)) +
      Math.min(25, Math.max(0, quizOrPerf)) +
      Math.min(25, Math.max(0, assignOrMidLab))
    );
  }, [courseType, attendance, quizOrPerf, assignOrMidLab, midterm]);

  const gradeRows = useMemo(() => {
    return DIU_GRADES.map((g) => {
      const needed = Math.max(0, g.min - preFinalTotal);
      const possible = needed <= 40;
      const achieved = preFinalTotal >= g.min;
      return {
        ...g,
        needed,
        possible,
        achieved,
      };
    });
  }, [preFinalTotal]);

  const retakeResult = useMemo(() => {
    const cr = Math.max(1, completedCredits);
    const rCr = Math.max(0.5, Math.min(cr, retakeCourseCredits));
    const oldPoints = currentCgpa * cr;
    const delta = (newGradeGp - oldGradeGp) * rCr;
    const newCgpa = Math.min(4.0, Math.max(0, (oldPoints + delta) / cr));
    return {
      newCgpa,
      diff: newCgpa - currentCgpa,
    };
  }, [currentCgpa, completedCredits, retakeCourseCredits, oldGradeGp, newGradeGp]);

  const fieldCls =
    "w-full h-[46px] px-3.5 rounded-[12px] border border-[var(--fbd)] bg-[var(--fld)] text-[14.5px] font-medium text-[var(--fg)] focus:outline-none focus:border-[var(--fg)] transition-colors";
  const labelCls = "block text-[12.5px] font-semibold text-[var(--fg)] mb-1.5";

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main className="w-full max-w-[1120px] mx-auto px-5 pt-8 pb-16 flex-1">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--bd)]">
          <div>
            <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[var(--mut)] uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-[#7c3aed]" />
              DIU 100-Mark Grading &amp; Retake Tool
            </span>
            <h1
              className="mt-2 text-[clamp(30px,5vw,48px)] font-extrabold tracking-[-0.045em] leading-[1.04]"
              style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
            >
              Marks Target &amp; Retake Simulator
            </h1>
            <p className="mt-2 text-[15px] text-[var(--mut)] max-w-[58ch]">
              Know exactly how many marks you need out of 40 in your DIU Final Exam to hit your target grade, or test how retaking a course impacts your CGPA.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-[14px] bg-[var(--sub)] border border-[var(--bd)] shrink-0">
            <button
              type="button"
              onClick={() => setTab("target")}
              className={`h-[38px] px-4 rounded-[10px] text-[13.5px] font-semibold transition-all cursor-pointer ${
                tab === "target"
                  ? "bg-[var(--card)] text-[var(--fg)] shadow-xs"
                  : "text-[var(--mut)] hover:text-[var(--fg)]"
              }`}
            >
              Final Marks Target
            </button>
            <button
              type="button"
              onClick={() => setTab("retake")}
              className={`h-[38px] px-4 rounded-[10px] text-[13.5px] font-semibold transition-all cursor-pointer ${
                tab === "retake"
                  ? "bg-[var(--card)] text-[var(--fg)] shadow-xs"
                  : "text-[var(--mut)] hover:text-[var(--fg)]"
              }`}
            >
              Retake CGPA Simulator
            </button>
          </div>
        </div>

        {tab === "target" ? (
          <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6 mt-7 items-start">
            {/* Pre-final Marks Input Card */}
            <section className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2
                  className="text-[19px] font-extrabold tracking-[-0.03em]"
                  style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                >
                  Pre-Final Marks (Out of 60)
                </h2>
                <button
                  type="button"
                  onClick={() => handleCourseTypeSwitch(courseType)}
                  className="text-[12px] font-semibold text-[var(--mut)] hover:text-[var(--fg)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)]">
                <button
                  type="button"
                  onClick={() => handleCourseTypeSwitch("theory")}
                  className={`h-[36px] rounded-[9px] text-[13px] font-semibold cursor-pointer ${
                    courseType === "theory"
                      ? "bg-[var(--card)] text-[var(--fg)] shadow-xs"
                      : "text-[var(--mut)]"
                  }`}
                >
                  Theory Course
                </button>
                <button
                  type="button"
                  onClick={() => handleCourseTypeSwitch("lab")}
                  className={`h-[36px] rounded-[9px] text-[13px] font-semibold cursor-pointer ${
                    courseType === "lab"
                      ? "bg-[var(--card)] text-[var(--fg)] shadow-xs"
                      : "text-[var(--mut)]"
                  }`}
                >
                  Lab Course
                </button>
              </div>

              {courseType === "theory" ? (
                <>
                  <div>
                    <label className={labelCls}>Attendance (Max 7)</label>
                    <input
                      type="number"
                      min={0}
                      max={7}
                      step={0.5}
                      value={attendance}
                      onChange={(e) => setAttendance(Number(e.target.value) || 0)}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Quiz Average (Max 15)</label>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.5}
                      value={quizOrPerf}
                      onChange={(e) => setQuizOrPerf(Number(e.target.value) || 0)}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Assignment &amp; Presentation (Max 13)</label>
                    <input
                      type="number"
                      min={0}
                      max={13}
                      step={0.5}
                      value={assignOrMidLab}
                      onChange={(e) => setAssignOrMidLab(Number(e.target.value) || 0)}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Midterm Exam (Max 25)</label>
                    <input
                      type="number"
                      min={0}
                      max={25}
                      step={0.5}
                      value={midterm}
                      onChange={(e) => setMidterm(Number(e.target.value) || 0)}
                      className={fieldCls}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className={labelCls}>Lab Attendance (Max 10)</label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.5}
                      value={attendance}
                      onChange={(e) => setAttendance(Number(e.target.value) || 0)}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Lab Performance &amp; Reports (Max 25)</label>
                    <input
                      type="number"
                      min={0}
                      max={25}
                      step={0.5}
                      value={quizOrPerf}
                      onChange={(e) => setQuizOrPerf(Number(e.target.value) || 0)}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Lab Midterm / Assessment (Max 25)</label>
                    <input
                      type="number"
                      min={0}
                      max={25}
                      step={0.5}
                      value={assignOrMidLab}
                      onChange={(e) => setAssignOrMidLab(Number(e.target.value) || 0)}
                      className={fieldCls}
                    />
                  </div>
                </>
              )}

              <div className="pt-4 border-t border-[var(--bd)] flex items-baseline justify-between">
                <span className="text-[14px] font-semibold text-[var(--mut)]">
                  Your Pre-Final Total
                </span>
                <span
                  className="text-[30px] font-extrabold tracking-[-0.04em]"
                  style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                >
                  {preFinalTotal.toFixed(1)} <span className="text-[15px] text-[var(--mut)]">/ 60</span>
                </span>
              </div>
            </section>

            {/* Target Grades Table */}
            <section className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6">
              <div className="flex items-center gap-2.5 pb-4 border-b border-[var(--bd)]">
                <Target className="w-5 h-5 text-[#7c3aed]" />
                <div>
                  <h2
                    className="text-[19px] font-extrabold tracking-[-0.03em]"
                    style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                  >
                    Required Marks in Final Exam (Out of 40)
                  </h2>
                  <p className="text-[13px] text-[var(--mut)]">
                    Based on official DIU 100-mark grading scale
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {gradeRows.map((row) => (
                  <div
                    key={row.grade}
                    className={`p-4 rounded-[16px] border transition-all ${
                      !row.possible
                        ? "border-[var(--bd)] bg-[var(--sub)] opacity-55"
                        : row.achieved
                        ? "border-[#1f9d55]/45 bg-[#1f9d55]/10"
                        : "border-[var(--bd)] bg-[var(--sub)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[22px] font-extrabold tracking-[-0.03em]"
                        style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                      >
                        {row.grade}
                      </span>
                      <span className="text-[12px] font-bold px-2 py-0.5 rounded-md bg-[var(--card)] border border-[var(--bd)]">
                        {row.gp.toFixed(2)} GP · {row.min}+
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 text-[13.5px] font-bold">
                      {row.achieved ? (
                        <span className="text-[#1f9d55] inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          Already secured!
                        </span>
                      ) : row.possible ? (
                        <span className="text-[var(--fg)]">
                          Need{" "}
                          <span className="text-[#7c3aed] dark:text-[#a78bfa] font-extrabold">
                            {row.needed.toFixed(1)}
                          </span>{" "}
                          / 40
                        </span>
                      ) : (
                        <span className="text-rose-500 inline-flex items-center gap-1.5">
                          <XCircle className="w-4 h-4" />
                          Need {row.needed.toFixed(1)} (&gt; 40)
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 mt-7 items-start">
            {/* Retake Simulator Inputs */}
            <section className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-5 h-5 text-[#1f9d55]" />
                <div>
                  <h2
                    className="text-[19px] font-extrabold tracking-[-0.03em]"
                    style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                  >
                    Retake / Improvement Impact
                  </h2>
                  <p className="text-[13px] text-[var(--mut)]">
                    See how replacing a low grade lifts your overall CGPA
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Current CGPA</label>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    step={0.01}
                    value={currentCgpa}
                    onChange={(e) => setCurrentCgpa(Math.min(4, Math.max(0, Number(e.target.value) || 0)))}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Total Completed Credits (including this course)</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    step={1}
                    value={completedCredits}
                    onChange={(e) => setCompletedCredits(Math.max(1, Number(e.target.value) || 1))}
                    className={fieldCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Retake Course Credits</label>
                  <select
                    value={retakeCourseCredits}
                    onChange={(e) => setRetakeCourseCredits(Number(e.target.value))}
                    className={fieldCls}
                  >
                    <option value={1}>1 Credit</option>
                    <option value={1.5}>1.5 Credits</option>
                    <option value={2}>2 Credits</option>
                    <option value={3}>3 Credits</option>
                    <option value={4}>4 Credits</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Previous Grade</label>
                  <select
                    value={oldGradeGp}
                    onChange={(e) => setOldGradeGp(Number(e.target.value))}
                    className={fieldCls}
                  >
                    {DIU_GRADES.map((g) => (
                      <option key={g.grade} value={g.gp}>
                        {g.grade} ({g.gp.toFixed(2)})
                      </option>
                    ))}
                    <option value={0}>F (0.00)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Expected New Grade</label>
                  <select
                    value={newGradeGp}
                    onChange={(e) => setNewGradeGp(Number(e.target.value))}
                    className={fieldCls}
                  >
                    {DIU_GRADES.map((g) => (
                      <option key={g.grade} value={g.gp}>
                        {g.grade} ({g.gp.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Retake Result */}
            <aside className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 space-y-4">
              <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--mut)]">
                Projected Result
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-[15px] font-semibold">New CGPA</span>
                <span
                  className="text-[44px] font-extrabold tracking-[-0.05em] leading-none"
                  style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                >
                  {retakeResult.newCgpa.toFixed(2)}
                </span>
              </div>
              <div
                className={`p-3.5 rounded-[14px] border text-[13.5px] font-bold flex items-center justify-between ${
                  retakeResult.diff > 0
                    ? "bg-[#1f9d55]/10 border-[#1f9d55]/35 text-[#1f9d55]"
                    : "bg-[var(--sub)] border-[var(--bd)] text-[var(--mut)]"
                }`}
              >
                <span>CGPA Change</span>
                <span>
                  {retakeResult.diff >= 0 ? "+" : ""}
                  {retakeResult.diff.toFixed(3)}
                </span>
              </div>
              <Link
                href="/tuition-calculator"
                className="inline-flex items-center justify-between w-full h-[42px] px-4 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)] hover:border-[var(--mut)] text-[13.5px] font-semibold"
              >
                <span>Estimate Retake Fee</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
