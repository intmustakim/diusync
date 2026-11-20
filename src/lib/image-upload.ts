import { normalizeMediaUrl } from "@/lib/utils";

/**
 * Safe client-side image processing and upload helper.
 * - Auto-compresses high-res camera/phone photos before uploading using HTML5 Canvas.
 * - Validates file size to never exceed Vercel's 4.5MB limit.
 * - Safely handles API responses without crashing on empty or non-JSON payloads.
 */

export async function compressImage(
  file: File,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.85
): Promise<File> {
  if (typeof window === "undefined") return file;

  // Don't compress non-raster images or already small files (< 350 KB)
  if (
    file.type === "image/svg+xml" ||
    file.type === "image/gif" ||
    file.size < 350 * 1024
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;

      if (width > maxWidth || height > maxHeight) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) return resolve(file);

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) return resolve(file);
          const compressed = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, ".webp"),
            {
              type: "image/webp",
              lastModified: Date.now(),
            }
          );
          resolve(compressed);
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };

    img.src = url;
  });
}

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

export async function uploadImageSafe(file: File): Promise<UploadResult> {
  try {
    // 1. Auto-compress high-res image
    const processedFile = await compressImage(file);

    // 2. Client-side size guard (Vercel has 4.5MB Serverless Function payload limit)
    if (processedFile.size > 4.5 * 1024 * 1024) {
      return {
        success: false,
        error: "Image file is too large (max 4.5 MB). Please choose a smaller photo.",
      };
    }

    // 3. Prepare FormData
    const formData = new FormData();
    formData.append("image", processedFile);

    // 4. Send upload request with full base URL
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    const uploadUrl = `${baseUrl}/api/upload`;

    const res = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
    });

    // 5. Read response text safely before parsing JSON
    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (res.ok && data?.success && (data?.data?.url || data?.url)) {
      let finalUrl = (data?.data?.url || data?.url) as string;
      finalUrl = normalizeMediaUrl(finalUrl);
      return {
        success: true,
        url: finalUrl,
      };
    }

    const errorMsg =
      data?.error?.message ||
      (res.status === 413
        ? "File size exceeds server limit (max 4.5 MB)."
        : res.status === 429
        ? "Upload rate limit reached. Please wait a minute and try again."
        : "Failed to upload image. Please try again or use another file.");

    // Resilient fallback 1: Try client-side direct ImgBB upload if server returned an error
    const clientApiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY || "d16f9e2279ed67d44e6531987b56a995";
    if (clientApiKey) {
      try {
        const fallbackForm = new FormData();
        fallbackForm.append("image", processedFile);
        const directRes = await fetch(`https://api.imgbb.com/1/upload?key=${clientApiKey}`, {
          method: "POST",
          body: fallbackForm,
        });
        if (directRes.ok) {
          const directData = await directRes.json();
          if (directData?.status === 200 && directData?.data?.url) {
            return {
              success: true,
              url: normalizeMediaUrl(directData.data.url),
            };
          }
        }
      } catch {
        // Fall through to client Firebase storage fallback
      }
    }

    // Resilient fallback 2: Save directly to Firebase Realtime Database using client SDK
    try {
      const { db } = await import("@/lib/firebase");
      const { ref, set } = await import("firebase/database");
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const res = reader.result as string;
          const commaIdx = res.indexOf(",");
          resolve(commaIdx !== -1 ? res.slice(commaIdx + 1) : res);
        };
        reader.onerror = reject;
        reader.readAsDataURL(processedFile);
      });

      const imageId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      await set(ref(db, `community/images/${imageId}`), {
        contentType: processedFile.type || "image/jpeg",
        data: base64Data,
        name: (processedFile.name || "image.png").replace(/[^a-zA-Z0-9._-]/g, "_"),
        size: processedFile.size,
        createdAt: Date.now(),
      });

      const ext = (processedFile.type?.split("/")[1] || "jpg").replace("jpeg", "jpg");
      return {
        success: true,
        url: `/image/${imageId}.${ext}`,
      };
    } catch (fallbackDbErr) {
      console.warn("Client fallback image upload failed:", fallbackDbErr);
    }

    return {
      success: false,
      error: errorMsg,
    };
  } catch (err: any) {
    // Ultimate client Firebase recovery fallback
    try {
      const processedFile = await compressImage(file);
      const { db } = await import("@/lib/firebase");
      const { ref, set } = await import("firebase/database");
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const res = reader.result as string;
          const commaIdx = res.indexOf(",");
          resolve(commaIdx !== -1 ? res.slice(commaIdx + 1) : res);
        };
        reader.onerror = reject;
        reader.readAsDataURL(processedFile);
      });

      const imageId = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      await set(ref(db, `community/images/${imageId}`), {
        contentType: processedFile.type || "image/jpeg",
        data: base64Data,
        name: (processedFile.name || "image.png").replace(/[^a-zA-Z0-9._-]/g, "_"),
        size: processedFile.size,
        createdAt: Date.now(),
      });

      const ext = (processedFile.type?.split("/")[1] || "jpg").replace("jpeg", "jpg");
      return {
        success: true,
        url: `/image/${imageId}.${ext}`,
      };
    } catch {
      // Fall through
    }

    return {
      success: false,
      error:
        err?.message || "Error uploading image. Please check your internet connection.",
    };
  }
}
