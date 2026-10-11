"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Calculator, Info, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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

      </main>
    </div>
  );
}
