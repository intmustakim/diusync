import { useState, useEffect } from "react";

export type AttendanceRecord = {
  courseCode: string;
  courseName: string;
  present: number;
  absent: number;
  lastMarkedDate?: string;
};

export function useAttendance() {
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceRecord>>({});
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadState = () => {
      try {
        const stored = localStorage.getItem("diu_routine_attendance");
        if (stored) {
          setAttendanceRecords(JSON.parse(stored));
        }
      } catch (e) {
        console.error("Failed to load attendance from localStorage", e);
      } finally {
        setIsLoaded(true);
      }
    };

    loadState();
    window.addEventListener("attendance_update", loadState);
    window.addEventListener("storage", loadState);

    return () => {
      window.removeEventListener("attendance_update", loadState);
      window.removeEventListener("storage", loadState);
    };
  }, []);

  const saveState = (newState: Record<string, AttendanceRecord>) => {
    try {
      localStorage.setItem("diu_routine_attendance", JSON.stringify(newState));
      setAttendanceRecords(newState);
      window.dispatchEvent(new Event("attendance_update"));
      window.dispatchEvent(new Event("personalization_update"));
    } catch (e) {
      console.error("Failed to save attendance", e);
    }
  };

  const getTodayDateString = () => new Date().toISOString().split('T')[0];

  const markPresent = (courseCode: string, courseName: string): boolean => {
    const today = getTodayDateString();
    const newState = { ...attendanceRecords };
    
    if (!newState[courseCode]) {
      newState[courseCode] = { courseCode, courseName, present: 0, absent: 0 };
    }
    
    if (newState[courseCode].lastMarkedDate === today) {
      return false; // Already marked today
    }
    
    newState[courseCode].present += 1;
    newState[courseCode].lastMarkedDate = today;
    saveState(newState);
    return true;
  };

  const markAbsent = (courseCode: string, courseName: string): boolean => {
    const today = getTodayDateString();
    const newState = { ...attendanceRecords };
    
    if (!newState[courseCode]) {
      newState[courseCode] = { courseCode, courseName, present: 0, absent: 0 };
    }
    
    if (newState[courseCode].lastMarkedDate === today) {
      return false; // Already marked today
    }
    
    newState[courseCode].absent += 1;
    newState[courseCode].lastMarkedDate = today;
    saveState(newState);
    return true;
  };

  const resetCourse = (courseCode: string) => {
    const newState = { ...attendanceRecords };
    if (newState[courseCode]) {
      newState[courseCode].present = 0;
      newState[courseCode].absent = 0;
      saveState(newState);
    }
  };
  
  const removeCourse = (courseCode: string) => {
    const newState = { ...attendanceRecords };
    delete newState[courseCode];
    saveState(newState);
  }

  const getPercentage = (courseCode: string): number => {
    const record = attendanceRecords[courseCode];
    if (!record) return 0;
    const total = record.present + record.absent;
    if (total === 0) return 0;
    return Math.round((record.present / total) * 100);
  };

  const getMarks = (percentage: number, totalClasses: number): number => {
    if (totalClasses === 0) return 0;
    if (percentage >= 90) return 7;
    if (percentage >= 85) return 6;
    if (percentage >= 80) return 5;
    if (percentage >= 75) return 4;
    if (percentage >= 70) return 3;
    if (percentage >= 65) return 2;
    if (percentage >= 60) return 1;
    return 0;
  };

  return {
    attendanceRecords,
    isLoaded,
    markPresent,
    markAbsent,
    resetCourse,
    removeCourse,
    getPercentage,
    getMarks,
  };
}
