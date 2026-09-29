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
  const [uid, setUid] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadState = () => {
      try {
        let storedUid = localStorage.getItem("diu_routine_uid");
        if (!storedUid) {
          const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
          storedUid = Array.from({length: 16}).map(() => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
          localStorage.setItem("diu_routine_uid", storedUid);
        }
        setUid(storedUid);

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

  const triggerUpdate = () => {
    window.dispatchEvent(new Event("personalization_update"));
    syncToCloud();
  };

  const syncToCloud = () => {
    const currentUid = localStorage.getItem("diu_routine_uid");
    if (!currentUid) return;
    
    import("@/lib/firebase").then(({ db }) => {
      import("firebase/database").then(({ ref, set }) => {
        const payload: Record<string, string | null> = {};
        // Sync these keys
        [
          'diu_routine_saved_student', 
          'diu_routine_saved_teacher', 
          'faculty_teacher_id', 
          'diu_routine_custom_student', 
          'diu_routine_attendance',
          'theme',
          'pref_eyeComfort',
          'pref_fontScale',
          'pref_minimalMode'
        ].forEach(key => {
          payload[key] = localStorage.getItem(key);
        });
        
        set(ref(db, `users/${currentUid}/settings`), payload).catch(console.error);
      });
    });
  };

  const restoreFromCloud = async (targetUid: string) => {
    const { db } = await import("@/lib/firebase");
    const { ref, get } = await import("firebase/database");
    
    const snapshot = await get(ref(db, `users/${targetUid}/settings`));
    if (snapshot.exists()) {
      const data = snapshot.val();
      Object.keys(data).forEach(key => {
        if (data[key] !== null && data[key] !== undefined) {
          localStorage.setItem(key, data[key]);
        } else {
          localStorage.removeItem(key);
        }
      });
      // Important: update the local UID to the restored one so future syncs go to the right place
      localStorage.setItem("diu_routine_uid", targetUid);
      setUid(targetUid);
      window.dispatchEvent(new Event("personalization_update"));
      return true;
    }
    return false;
  };

  const saveRoutine = (routine: SavedRoutine | null) => {
    if (routine) {
      localStorage.setItem("diu_routine_saved_student", JSON.stringify(routine));
    } else {
      localStorage.removeItem("diu_routine_saved_student");
    }
    setSavedRoutine(routine);
    triggerUpdate();
  };

  const saveTeacher = (teacher: SavedTeacher | null) => {
    if (teacher) {
      localStorage.setItem("diu_routine_saved_teacher", JSON.stringify(teacher));
    } else {
      localStorage.removeItem("diu_routine_saved_teacher");
    }
    setSavedTeacher(teacher);
    triggerUpdate();
  };

  const saveCustomClasses = (classes: ClassEntry[] | null) => {
    if (classes && classes.length > 0) {
      localStorage.setItem("diu_routine_custom_student", JSON.stringify(classes));
    } else {
      localStorage.removeItem("diu_routine_custom_student");
    }
    setSavedCustomClasses(classes);
    triggerUpdate();
  };

  const logoutFaculty = () => {
    localStorage.removeItem("faculty_teacher_id");
    setFacultyTeacherId(null);
    triggerUpdate();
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
    uid,
    isLoaded,
    restoreFromCloud,
    syncToCloud
  };
}
