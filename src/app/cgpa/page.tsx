"use client";

import { useState } from "react";
import { Plus, Trash2, Calculator, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SiteHeader } from "@/components/SiteHeader";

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
        
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">CGPA / SGPA Calculator</h1>
          <p className="text-muted-foreground">Calculate your semester grade point average based on DIU grading system.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Semester Grades
            </CardTitle>
            <CardDescription>Enter your courses, credits, and expected/achieved grades.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            
            <div className="grid grid-cols-[1fr_80px_100px_40px] gap-2 md:gap-4 font-medium text-sm text-muted-foreground px-1">
              <div>Course Name (Optional)</div>
              <div>Credits</div>
              <div>Grade</div>
              <div></div>
            </div>

            <div className="space-y-3">
              {courses.map((course) => (
                <div key={course.id} className="grid grid-cols-[1fr_80px_100px_40px] gap-2 md:gap-4 items-center">
                  <Input 
                    placeholder="e.g. CSE 111" 
                    value={course.name}
                    onChange={(e) => updateCourse(course.id, "name", e.target.value)}
                  />
                  <Input 
                    type="number" 
                    min="1" 
                    max="6"
                    value={course.credits}
                    onChange={(e) => updateCourse(course.id, "credits", parseFloat(e.target.value))}
                  />
                  <Select value={course.grade} onValueChange={(val) => updateCourse(course.id, "grade", val)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(GRADE_POINTS).map((grade) => (
                        <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => removeCourse(course.id)}
                    disabled={courses.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <Button variant="outline" className="w-full mt-4 border-dashed" onClick={addCourse}>
              <Plus className="h-4 w-4 mr-2" /> Add Course
            </Button>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 bg-muted/30 pt-6 border-t">
            <Button className="w-full h-12 text-md" onClick={calculateSGPA}>
              Calculate SGPA
            </Button>

            {sgpa !== null && (
              <div className="w-full p-6 rounded-xl bg-primary/10 border border-primary/20 flex flex-col items-center justify-center text-center space-y-2 animate-in fade-in zoom-in duration-300">
                <p className="text-sm font-medium text-primary">Your SGPA is</p>
                <h2 className="text-5xl font-black text-primary">{sgpa.toFixed(2)}</h2>
                <p className="text-xs text-muted-foreground mt-2">
                  Total Credits: {courses.reduce((acc, curr) => acc + (Number(curr.credits) || 0), 0)}
                </p>
              </div>
            )}
          </CardFooter>
        </Card>

        <Card className="bg-blue-500/5 border-blue-500/20">
          <CardContent className="flex items-start gap-3 pt-6 text-sm text-blue-600 dark:text-blue-400">
            <Info className="h-5 w-5 shrink-0 mt-0.5" />
            <p>
              This calculator uses the standard DIU grading system (A+ = 4.00, A = 3.75, A- = 3.50, B+ = 3.25, B = 3.00, B- = 2.75, C+ = 2.50, C = 2.25, D = 2.00, F = 0.00).
            </p>
          </CardContent>
        </Card>

      </main>
    </div>
  );
}
