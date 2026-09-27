import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import type { ClassEntry } from "@/lib/types";

export type SavedRoutine = {
  department: string;
  batch: string;
  section: string;
};

export type SavedTeacher = {
  department: string | null;
  initials: string;
  name: string;
};

export function usePersonalization() {
  const [savedRoutine, setSavedRoutine] = useState<SavedRoutine | null>(null);
  const [savedTeacher, setSavedTeacher] = useState<SavedTeacher | null>(null);
  const [facultyTeacherId, setFacultyTeacherId] = useState<string | null>(null);
  const [savedCustomClasses, setSavedCustomClasses] = useState<ClassEntry[] | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadState = () => {
      try {
        const routine = localStorage.getItem("diu_routine_saved_student");
        if (routine) {
          setSavedRoutine(JSON.parse(routine));
        } else {
          setSavedRoutine(null);
        }
        
        const teacher = localStorage.getItem("diu_routine_saved_teacher");
        if (teacher) {
          setSavedTeacher(JSON.parse(teacher));
        } else {
          setSavedTeacher(null);
        }
        
        const facultyId = localStorage.getItem("faculty_teacher_id");
        setFacultyTeacherId(facultyId || null);

        const custom = localStorage.getItem("diu_routine_custom_student");
        if (custom) {
          setSavedCustomClasses(JSON.parse(custom));
        } else {
          setSavedCustomClasses(null);
        }

        let storedDeviceId = localStorage.getItem("diu_routine_device_id");
        if (!storedDeviceId) {
          storedDeviceId = uuidv4();
          localStorage.setItem("diu_routine_device_id", storedDeviceId);
        }
        setDeviceId(storedDeviceId);
      } catch (e) {
        console.error("Failed to load personalization from localStorage", e);
      } finally {
        setIsLoaded(true);
      }
    };

    loadState();

    window.addEventListener("personalization_update", loadState);
    window.addEventListener("storage", loadState);

    return () => {
      window.removeEventListener("personalization_update", loadState);
      window.removeEventListener("storage", loadState);
    };
  }, []);

  const saveRoutine = (routine: SavedRoutine | null) => {
    if (routine) {
      localStorage.setItem("diu_routine_saved_student", JSON.stringify(routine));
    } else {
      localStorage.removeItem("diu_routine_saved_student");
    }
    setSavedRoutine(routine);
    window.dispatchEvent(new Event("personalization_update"));
  };

  const saveTeacher = (teacher: SavedTeacher | null) => {
    if (teacher) {
      localStorage.setItem("diu_routine_saved_teacher", JSON.stringify(teacher));
    } else {
      localStorage.removeItem("diu_routine_saved_teacher");
    }
    setSavedTeacher(teacher);
    window.dispatchEvent(new Event("personalization_update"));
  };

  const saveCustomClasses = (classes: ClassEntry[] | null) => {
    if (classes && classes.length > 0) {
      localStorage.setItem("diu_routine_custom_student", JSON.stringify(classes));
    } else {
      localStorage.removeItem("diu_routine_custom_student");
    }
    setSavedCustomClasses(classes);
    window.dispatchEvent(new Event("personalization_update"));
  };

  const logoutFaculty = () => {
    localStorage.removeItem("faculty_teacher_id");
    setFacultyTeacherId(null);
    window.dispatchEvent(new Event("personalization_update"));
  };

  return {
    savedRoutine,
    saveRoutine,
    savedTeacher,
    saveTeacher,
    facultyTeacherId,
    logoutFaculty,
    savedCustomClasses,
    saveCustomClasses,
    deviceId,
    isLoaded
  };
}
