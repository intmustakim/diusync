import { useState, useEffect } from 'react';
import { ref, onValue, set } from 'firebase/database';
import { db } from '@/lib/firebase';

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
    const unsubscribe = onValue(imageRef, (snapshot) => {
      if (snapshot.exists()) {
        const url = snapshot.val();
        if (isMounted) {
          setImageUrl(url);
          setLoading(false);
        }
      } else {
        // Image does not exist in Firebase, we need to resolve it via API fallback
        if (!dept || !name) {
          if (isMounted) setLoading(false);
          return;
        }

        const cacheKey = facultyId;
        
        if (!resolutionCache.has(cacheKey)) {
          const promise = fetch(
            `/api/faculty-image?facultyId=${facultyId}&dept=${encodeURIComponent(dept)}&name=${encodeURIComponent(name)}&designation=${encodeURIComponent(designation || '')}`
          )
            .then(res => res.json())
            .then(data => data.url || null)
            .catch((err) => {
               console.error("Failed to resolve faculty image:", err);
               return null;
            });
            
          resolutionCache.set(cacheKey, promise);
        }

        resolutionCache.get(cacheKey)!.then((resolvedUrl) => {
           if (isMounted && !snapshot.exists()) {
              // The API should have saved it to Firebase, triggering this onValue again.
              // But just in case we get here and it's still missing, we set it directly.
              setImageUrl(resolvedUrl);
              setLoading(false);
           }
        });
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [facultyId, dept, name, designation]);

  return { imageUrl, loading };
}
