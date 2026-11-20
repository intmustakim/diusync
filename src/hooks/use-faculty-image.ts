import { useState, useEffect } from 'react';
import { ref, onValue, set } from 'firebase/database';
import { db } from '@/lib/firebase';
import { normalizeMediaUrl } from '@/lib/utils';

// Global cache to prevent duplicate concurrent network requests for the same faculty image
const resolutionCache = new Map<string, Promise<string | null>>();

export function useFacultyImage(
  facultyId: string | undefined, 
  dept: string | undefined, 
  name: string | undefined, 
  designation?: string
) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!facultyId) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    const imageRef = ref(db, `faculty/${facultyId}/image`);
    
    // Set up a real-time listener for the image
    const unsubscribe = onValue(
      imageRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const url = normalizeMediaUrl(snapshot.val());
          if (isMounted) {
            setImageUrl(url);
            setLoading(false);
          }
        } else {
          if (isMounted) {
            setImageUrl(null);
            setLoading(false);
          }
        }
      },
      (err) => {
        console.warn("Faculty image listener error:", err);
        if (isMounted) {
          setLoading(false);
        }
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [facultyId, dept, name, designation]);

  return { imageUrl, loading };
}
