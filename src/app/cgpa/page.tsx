"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Calculator, Info, ArrowLeft, GraduationCap, Award, BookOpen, CheckCircle2, ShieldCheck, Scale, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SiteFooter } from "@/components/SiteFooter";

// DIU Grading System
const GRADE_POINTS: Record<string, number> = {
  "A+": 4.00,
  "A": 3.75,
  "A-": 3.50,
  "B+": 3.25,
  "B": 3.00,
  "B-": 2.75,
  "C+": 2.50,
  "C": 2.25,
  "D": 2.00,
  "F": 0.00,
};

interface Course {
  id: string;
  name: string;
  credits: number;
  grade: string;
}

export default function CGPACalculator() {
  const [courses, setCourses] = useState<Course[]>([
    { id: "1", name: "", credits: 3, grade: "A+" }
  ]);
  const [sgpa, setSgpa] = useState<number | null>(null);

  const addCourse = () => {
    setCourses([...courses, { id: Date.now().toString(), name: "", credits: 3, grade: "A+" }]);
  };

  const removeCourse = (id: string) => {
    setCourses(courses.filter((c) => c.id !== id));
  };

  const updateCourse = (id: string, field: keyof Course, value: any) => {
    setCourses(courses.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const calculateSGPA = () => {
    let totalCredits = 0;
    let totalPoints = 0;

    courses.forEach((course) => {
      const credits = Number(course.credits) || 0;
      const points = GRADE_POINTS[course.grade] || 0;
      
      if (credits > 0 && course.grade !== "F") { // Usually F credits are counted in attempted, but 0 points. Wait, yes they are counted.
        totalCredits += credits;
        totalPoints += (credits * points);
      } else if (course.grade === "F") {
        totalCredits += credits;
      }
    });

    if (totalCredits > 0) {
      setSgpa(Number((totalPoints / totalCredits).toFixed(2)));
    } else {
      setSgpa(0);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <main className="container mx-auto max-w-2xl px-4 py-8 space-y-6">
        
        <div className="flex items-center gap-3">
          <Link href="/menu" className="w-10 h-10 flex items-center justify-center rounded-full bg-secondary/60 hover:bg-secondary text-foreground transition-all active:scale-95 shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">CGPA / SGPA Calculator</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Calculate your semester grade point average based on DIU grading system.</p>
          </div>
        </div>

        <Card className="border-border/60 bg-card/90 backdrop-blur-md shadow-sm overflow-hidden">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4 border-b border-border/40">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl font-bold text-foreground">
              <Calculator className="h-5 w-5 text-primary" />
              Semester Grades
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground">
              Enter your courses, credits, and expected or achieved grades.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-3 sm:p-6 space-y-4">
            
            <div className="hidden sm:grid sm:grid-cols-[1fr_90px_110px_40px] gap-3 font-semibold text-xs tracking-wider uppercase text-muted-foreground px-2">
              <div>Course Name (Optional)</div>
              <div>Credits</div>
              <div>Grade</div>
              <div></div>
            </div>

            <div className="space-y-3">
              {courses.map((course, index) => (
                <div 
                  key={course.id} 
                  className="flex flex-col sm:grid sm:grid-cols-[1fr_90px_110px_40px] gap-2 sm:gap-3 p-3.5 sm:p-1.5 rounded-2xl sm:rounded-xl border border-border/60 sm:border-0 bg-secondary/30 sm:bg-transparent shadow-xs sm:shadow-none"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground sm:hidden shrink-0 w-6">#{index + 1}</span>
                    <Input 
                      placeholder="e.g. CSE 111" 
                      value={course.name}
                      onChange={(e) => updateCourse(course.id, "name", e.target.value)}
                      className="flex-1 bg-background border-border/60 h-10 text-sm"
                    />
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 sm:hidden shrink-0 h-9 w-9 rounded-xl"
                      onClick={() => removeCourse(course.id)}
                      disabled={courses.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 sm:contents">
                    <div className="space-y-1 sm:space-y-0">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider sm:hidden block pl-1">Credits</span>
                      <Input 
                        type="number" 
                        min="1" 
                        max="6"
                        placeholder="Credits"
                        value={course.credits}
                        onChange={(e) => updateCourse(course.id, "credits", parseFloat(e.target.value))}
                        className="bg-background border-border/60 h-10 text-sm text-center sm:text-left"
                      />
                    </div>
                    <div className="space-y-1 sm:space-y-0">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider sm:hidden block pl-1">Grade</span>
                      <Select value={course.grade} onValueChange={(val) => updateCourse(course.id, "grade", val)}>
                        <SelectTrigger className="w-full bg-background border-border/60 h-10 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.keys(GRADE_POINTS).map((grade) => (
                            <SelectItem key={grade} value={grade}>{grade} ({GRADE_POINTS[grade].toFixed(2)})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="hidden sm:flex text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0 h-10 w-10 rounded-xl"
                    onClick={() => removeCourse(course.id)}
                    disabled={courses.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <Button variant="outline" className="w-full h-11 border-dashed border-border/80 hover:border-primary/50 text-foreground font-semibold rounded-xl" onClick={addCourse}>
              <Plus className="h-4 w-4 mr-2 text-primary" /> Add Course
            </Button>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 bg-muted/20 dark:bg-muted/10 p-4 sm:p-6 border-t border-border/40">
            <Button className="w-full h-12 text-sm sm:text-base font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/20 rounded-xl active:scale-[0.99] transition-all" onClick={calculateSGPA}>
              Calculate SGPA
            </Button>

            {sgpa !== null && (
              <div className="w-full p-6 rounded-2xl bg-primary/10 border border-primary/30 flex flex-col items-center justify-center text-center space-y-2 animate-in fade-in zoom-in duration-300">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-primary">Your Semester SGPA</p>
                <h2 className="text-4xl sm:text-5xl font-black text-primary tracking-tight">{sgpa.toFixed(2)}</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Total Credits Calculated: <span className="font-bold text-foreground">{courses.reduce((acc, curr) => acc + (Number(curr.credits) || 0), 0)}</span>
                </p>
              </div>
            )}
          </CardFooter>
        </Card>

        <Card className="bg-blue-500/5 dark:bg-blue-500/10 border-blue-500/20 rounded-2xl shadow-none">
          <CardContent className="flex items-start gap-3 p-4 sm:p-5 text-xs sm:text-sm text-blue-700 dark:text-blue-300">
            <Info className="h-5 w-5 shrink-0 mt-0.5 text-blue-500" />
            <p className="leading-relaxed">
              This calculator uses the standard DIU grading policy (A+ = 4.00, A = 3.75, A- = 3.50, B+ = 3.25, B = 3.00, B- = 2.75, C+ = 2.50, C = 2.25, D = 2.00, F = 0.00).
            </p>
          </CardContent>
        </Card>

        {/* Comprehensive DIU Grading System & Academic Regulations Guide */}
        <section className="mt-12 pt-8 border-t border-border/60 space-y-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider border border-primary/20">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Academic Regulations & Guidelines</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              Daffodil International University (DIU) Grading System & CGPA Manual
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Understand how credit hours, grade points, SGPA, and cumulative CGPA are calculated across all undergraduate and graduate departments.
            </p>
          </div>

          {/* Official Grade Scale Table */}
          <div className="rounded-2xl border border-border/80 bg-card overflow-hidden">
            <div className="p-4 bg-muted/40 border-b border-border/80 font-bold text-xs uppercase tracking-wider text-foreground">
              Official DIU Numerical & Letter Grade Equivalents
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-muted/20 border-b border-border/60 text-muted-foreground font-semibold">
                  <tr>
                    <th className="p-3 sm:p-3.5">Numerical Score</th>
                    <th className="p-3 sm:p-3.5">Letter Grade</th>
                    <th className="p-3 sm:p-3.5">Grade Point</th>
                    <th className="p-3 sm:p-3.5">Assessment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-muted-foreground">
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">80% and above</td>
                    <td className="p-3 sm:p-3.5 font-bold text-emerald-600 dark:text-emerald-400">A+</td>
                    <td className="p-3 sm:p-3.5 font-mono">4.00</td>
                    <td className="p-3 sm:p-3.5">Outstanding</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">75% to below 80%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-emerald-600 dark:text-emerald-400">A</td>
                    <td className="p-3 sm:p-3.5 font-mono">3.75</td>
                    <td className="p-3 sm:p-3.5">Excellent</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">70% to below 75%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-blue-600 dark:text-blue-400">A-</td>
                    <td className="p-3 sm:p-3.5 font-mono">3.50</td>
                    <td className="p-3 sm:p-3.5">Very Good</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">65% to below 70%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-blue-600 dark:text-blue-400">B+</td>
                    <td className="p-3 sm:p-3.5 font-mono">3.25</td>
                    <td className="p-3 sm:p-3.5">Good</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">60% to below 65%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-foreground">B</td>
                    <td className="p-3 sm:p-3.5 font-mono">3.00</td>
                    <td className="p-3 sm:p-3.5">Satisfactory</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">55% to below 60%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-foreground">B-</td>
                    <td className="p-3 sm:p-3.5 font-mono">2.75</td>
                    <td className="p-3 sm:p-3.5">Above Average</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">50% to below 55%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-amber-600 dark:text-amber-400">C+</td>
                    <td className="p-3 sm:p-3.5 font-mono">2.50</td>
                    <td className="p-3 sm:p-3.5">Average</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">45% to below 50%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-amber-600 dark:text-amber-400">C</td>
                    <td className="p-3 sm:p-3.5 font-mono">2.25</td>
                    <td className="p-3 sm:p-3.5">Below Average</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">40% to below 45%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-amber-700 dark:text-amber-300">D</td>
                    <td className="p-3 sm:p-3.5 font-mono">2.00</td>
                    <td className="p-3 sm:p-3.5">Pass</td>
                  </tr>
                  <tr>
                    <td className="p-3 sm:p-3.5 font-medium text-foreground">Below 40%</td>
                    <td className="p-3 sm:p-3.5 font-bold text-red-600 dark:text-red-400">F</td>
                    <td className="p-3 sm:p-3.5 font-mono">0.00</td>
                    <td className="p-3 sm:p-3.5">Fail</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Academic Policies Cards */}
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="p-5 rounded-2xl border border-border/80 bg-card/70 space-y-2">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Scale className="h-4 w-4 text-primary" />
                How SGPA is Calculated
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Semester Grade Point Average (SGPA) is the weighted average of grade points earned in all courses taken in a single term:
              </p>
              <div className="p-2.5 rounded-xl bg-secondary/80 text-[11px] font-mono text-foreground border border-border/60">
                SGPA = &Sigma;(Credit Hours &times; Grade Point) / &Sigma;(Total Credit Hours)
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-border/80 bg-card/70 space-y-2">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Academic Probation Policy
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Students must maintain a minimum cumulative CGPA of 2.00 to avoid probation. If a student&apos;s CGPA falls below 2.00 in two consecutive terms, counseling and credit reduction are instituted by the department.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border/80 bg-card/70 space-y-2">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Award className="h-4 w-4 text-purple-500" />
                Dean&apos;s Honor & Scholarships
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Students earning an SGPA of 3.80 or higher with a minimum full course load (12+ credits) and zero incomplete/F grades become eligible for the prestigious Dean&apos;s Honor List and semester tuition waivers.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border/80 bg-card/70 space-y-2">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-500" />
                Course Retake & Improvement
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Students receiving a grade of &apos;B-&apos; or lower (below 2.75) may retake the course once for grade improvement. When repeated, the higher grade earned is incorporated into the cumulative CGPA.
              </p>
            </div>
          </div>
        </section>

      </main>

      <SiteFooter />
    </div>
  );
}
