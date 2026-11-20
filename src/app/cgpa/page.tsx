"use client";

import { useState } from "react";
import {
  Calculator,
  Plus,
  Trash2,
  ChevronDown,
  Info,
  GraduationCap,
  Scale,
  AlertTriangle,
  Award,
  BookOpen,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import "./cgpa.css";

const GR: [string, number][] = [
  ["A+", 4],
  ["A", 3.75],
  ["A-", 3.5],
  ["B+", 3.25],
  ["B", 3],
  ["B-", 2.75],
  ["C+", 2.5],
  ["C", 2.25],
  ["D", 2],
  ["F", 0],
];

interface CourseRow {
  id: string;
  name: string;
  credits: string;
  grade: string;
}

const INITIAL_COURSES: CourseRow[] = [
  { id: "1", name: "", credits: "3", grade: "A+" },
  { id: "2", name: "", credits: "3", grade: "A" },
  { id: "3", name: "", credits: "3", grade: "A-" },
  { id: "4", name: "", credits: "1.5", grade: "A+" },
];

const GRADING_TABLE = [
  ["80% and above", "A+", "4.00", "Outstanding"],
  ["75% to below 80%", "A", "3.75", "Excellent"],
  ["70% to below 75%", "A-", "3.50", "Very Good"],
  ["65% to below 70%", "B+", "3.25", "Good"],
  ["60% to below 65%", "B", "3.00", "Satisfactory"],
  ["55% to below 60%", "B-", "2.75", "Above Average"],
  ["50% to below 55%", "C+", "2.50", "Average"],
  ["45% to below 50%", "C", "2.25", "Below Average"],
  ["40% to below 45%", "D", "2.00", "Pass"],
  ["Below 40%", "F", "0.00", "Fail"],
];

export default function CGPACalculator() {
  const [courses, setCourses] = useState<CourseRow[]>(INITIAL_COURSES);

  const addCourse = () => {
    setCourses((prev) => [
      ...prev,
      { id: Date.now().toString(), name: "", credits: "3", grade: "A+" },
    ]);
  };

  const removeCourse = (id: string) => {
    if (courses.length <= 1) return;
    setCourses((prev) => prev.filter((c) => c.id !== id));
  };

  const updateCourse = (id: string, field: "name" | "credits" | "grade", value: string) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  // Live SGPA calculation matching reference
  let totalCredits = 0;
  let totalPoints = 0;
  courses.forEach((r) => {
    const c = parseFloat(r.credits) || 0;
    const gPair = GR.find((x) => x[0] === r.grade);
    const g = gPair ? gPair[1] : 0;
    totalCredits += c;
    totalPoints += c * g;
  });

  const sgpaValue = totalCredits ? totalPoints / totalCredits : 0;
  const sgpaText = sgpaValue.toFixed(2);
  const totalCreditsText = totalCredits % 1 ? totalCredits.toFixed(1) : totalCredits.toString();
  const standingText = !totalCredits
    ? "–"
    : sgpaValue >= 3
    ? "Good standing"
    : sgpaValue >= 2
    ? "Satisfactory"
    : "Below probation limit";

  const handleCalculateClick = () => {
    if (typeof window !== "undefined" && window.innerWidth < 900) {
      document.getElementById("res")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="cgpa-page flex-1 w-full pb-16">
        <div className="w">
          {/* Page Header */}
          <div className="ph">
            <span className="ey">
              <Calculator className="i w-[18px] h-[18px]" />
              Academic utilities
            </span>
            <h1>CGPA / SGPA Calculator</h1>
            <p>
              Calculate your semester grade point average based on the official Daffodil International
              University grading scale.
            </p>
          </div>

          {/* Calculator Layout */}
          <div className="cl">
            {/* Courses Input Panel */}
            <div className="cp">
              <div className="ch">
                <div>
                  <h2>Semester courses</h2>
                  <p>Enter credit hours and expected letter grades.</p>
                </div>
                <span className="cn" id="cn">
                  {courses.length} {courses.length > 1 ? "courses" : "course"}
                </span>
              </div>

              <div className="ch2 lb" aria-hidden="true">
                <span>Course name (optional)</span>
                <span>Credits</span>
                <span>Grade</span>
                <span></span>
              </div>

              <div className="rows" id="rows">
                {courses.map((r) => (
                  <div className="cr" key={r.id}>
                    <label className="fl nm">
                      <input
                        type="text"
                        value={r.name}
                        onChange={(e) => updateCourse(r.id, "name", e.target.value)}
                        placeholder="e.g. CSE 111"
                        aria-label="Course name"
                      />
                    </label>

                    <label className="fl">
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.5"
                        value={r.credits}
                        onChange={(e) => updateCourse(r.id, "credits", e.target.value)}
                        placeholder="Credits"
                        aria-label="Credits"
                      />
                    </label>

                    <label className="fl sel">
                      <select
                        value={r.grade}
                        onChange={(e) => updateCourse(r.id, "grade", e.target.value)}
                        aria-label="Grade"
                      >
                        {GR.map(([g, pts]) => (
                          <option key={g} value={g}>
                            {g} ({pts.toFixed(2)})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="i w-4 h-4" />
                    </label>

                    <button
                      type="button"
                      className="x"
                      onClick={() => removeCourse(r.id)}
                      aria-label="Remove course"
                      disabled={courses.length <= 1}
                    >
                      <Trash2 className="i w-[18px] h-[18px]" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="ba">
                <button type="button" className="btn dash" id="add" onClick={addCourse}>
                  <Plus className="i w-[18px] h-[18px]" />
                  Add another course
                </button>
                <button type="button" className="btn p" id="go" onClick={handleCalculateClick}>
                  <Calculator className="i w-[18px] h-[18px]" />
                  Calculate SGPA
                </button>
              </div>
            </div>

            {/* Sticky Result Aside */}
            <aside className="rs" id="res" aria-live="polite">
              <div className="lab">Calculated result</div>
              <div className="big">
                <b id="sg">{sgpaText}</b>
                <span>/ 4.00</span>
              </div>
              <dl>
                <div>
                  <dt>Total credit hours</dt>
                  <dd id="tc">{totalCreditsText}</dd>
                </div>
                <div>
                  <dt>Academic standing</dt>
                  <dd id="st">{standingText}</dd>
                </div>
              </dl>
              <div className="nt">
                <Info className="i w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Based on official DIU numerical and letter grade equivalents (A+ = 4.00, A = 3.75, A- = 3.50).
                </span>
              </div>
            </aside>
          </div>

          {/* Academic Regulations & Grading Guide Section */}
          <section className="gd">
            <div className="gh">
              <span className="ey">
                <GraduationCap className="i w-[18px] h-[18px]" />
                Academic regulations
              </span>
              <h2>DIU Grading System &amp; CGPA Guidelines</h2>
              <p>
                Standard grading policy and academic evaluation rules followed by Daffodil
                International University.
              </p>
            </div>

            <div className="tb2">
              <div className="cap">Official DIU numerical &amp; letter grade equivalents</div>
              <div className="sc">
                <table>
                  <thead>
                    <tr>
                      <th>Numerical score</th>
                      <th>Letter grade</th>
                      <th>Grade point</th>
                      <th>Assessment status</th>
                    </tr>
                  </thead>
                  <tbody id="gt">
                    {GRADING_TABLE.map((row) => (
                      <tr key={row[1]}>
                        <td>{row[0]}</td>
                        <td>
                          <span className="lt">{row[1]}</span>
                        </td>
                        <td>{row[2]}</td>
                        <td>{row[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pg2">
              <div className="gc">
                <span className="ic">
                  <Scale className="i w-5 h-5" />
                </span>
                <h3>How SGPA is calculated</h3>
                <p>
                  Semester Grade Point Average (SGPA) is the weighted average of grade points
                  earned in all courses taken in a single term:
                </p>
                <code className="fm">
                  SGPA = Σ(Credit Hours × Grade Point) / Σ(Total Credit Hours)
                </code>
              </div>

              <div className="gc">
                <span className="ic">
                  <AlertTriangle className="i w-5 h-5" />
                </span>
                <h3>Academic probation policy</h3>
                <p>
                  Students must maintain a minimum cumulative CGPA of 2.00 to avoid probation. If
                  CGPA falls below 2.00 in two consecutive terms, counseling and credit reduction are
                  instituted.
                </p>
              </div>

              <div className="gc">
                <span className="ic">
                  <Award className="i w-5 h-5" />
                </span>
                <h3>Dean’s honor &amp; scholarships</h3>
                <p>
                  Students earning an SGPA of 3.80 or higher with a full course load (12+ credits) and
                  zero incomplete/F grades become eligible for the Dean’s Honor List and tuition
                  waivers.
                </p>
              </div>

              <div className="gc">
                <span className="ic">
                  <BookOpen className="i w-5 h-5" />
                </span>
                <h3>Course retake &amp; improvement</h3>
                <p>
                  Students receiving a grade of ‘B-’ or lower (below 2.75) may retake the course once
                  for grade improvement. When repeated, the higher grade earned is incorporated.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
