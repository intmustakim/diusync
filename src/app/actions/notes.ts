"use server";

import { uploadFileToDrive } from "@/lib/drive";
import {
  saveNoteToDb,
  sanitizeNote,
  HandNote,
  NoteFileType,
  SafeHandNote,
  isDiuEmail,
  verifyUploadToken,
  validateFileMagicBytes,
  generateShortNoteId,
} from "@/lib/notes";

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB limit

export async function uploadNoteAction(formData: FormData): Promise<{
  success: boolean;
  message?: string;
  error?: string;
  note?: SafeHandNote;
}> {
  try {
    // 1. Anti-bot honeypot check
    const honeypot = (formData.get("_hp_trap") as string || "").trim();
    if (honeypot) {
      return { success: false, error: "Automated submission rejected." };
    }

    // 2. DIU Student Email & Upload Authorization Token Verification
    const uploaderEmail = (formData.get("uploaderEmail") as string || "").trim().toLowerCase();
    const uploadToken = (formData.get("uploadToken") as string || "").trim();

    if (!uploaderEmail || !isDiuEmail(uploaderEmail)) {
      return {
        success: false,
        error: "A valid verified DIU student email (@diu.edu.bd) is required to upload notes.",
      };
    }

    const isAuthorized = verifyUploadToken(uploaderEmail, uploadToken);
    if (!isAuthorized) {
      return {
        success: false,
        error: "Email verification token is invalid or expired. Please verify your student email first.",
      };
    }

    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string || "").trim();
    const department = (formData.get("department") as string || "SWE").trim().toUpperCase();
    const courseCode = (formData.get("courseCode") as string || "").trim().toUpperCase();
    const courseTitle = (formData.get("courseTitle") as string || "").trim();
    const semester = (formData.get("semester") as string || "").trim();
    const topic = (formData.get("topic") as string || "").trim();
    const description = (formData.get("description") as string || "").trim();
    const uploaderName = (formData.get("uploaderName") as string || "DIU Student").trim();
    const uploaderStudentId = (formData.get("uploaderStudentId") as string || "").trim();

    if (!file) {
      return { success: false, error: "Please select a file to upload." };
    }

    if (!title) {
      return { success: false, error: "Note title is required." };
    }

    if (file.size > MAX_FILE_SIZE) {
      return { success: false, error: "File size exceeds maximum allowed limit of 25MB." };
    }

    // 3. Determine file type
    const originalName = file.name || "document.pdf";
    const lowerName = originalName.toLowerCase();
    let fileType: NoteFileType = "pdf";

    if (lowerName.endsWith(".pdf")) {
      fileType = "pdf";
    } else if (lowerName.endsWith(".docx")) {
      fileType = "docx";
    } else if (lowerName.endsWith(".doc")) {
      fileType = "doc";
    } else {
      return {
        success: false,
        error: "Only PDF (.pdf) and Word documents (.docx, .doc) are supported.",
      };
    }

    // 4. Convert to Buffer & Deep Magic Bytes Check
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const magicCheck = validateFileMagicBytes(buffer, fileType);
    if (!magicCheck.valid) {
      return {
        success: false,
        error: magicCheck.error || "Corrupted or invalid file format.",
      };
    }

    // 5. Upload directly to Google Drive
    const driveResult = await uploadFileToDrive({
      buffer,
      fileName: originalName,
      mimeType:
        file.type ||
        (fileType === "pdf"
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    });

    // 6. Store in Firebase RTDB
    const noteId = generateShortNoteId();
    const newNote: HandNote = {
      id: noteId,
      title,
      department,
      courseCode: courseCode || department,
      driveFileId: driveResult.fileId,
      fileName: driveResult.fileName,
      fileSize: driveResult.size,
      fileType,
      mimeType: driveResult.mimeType,
      uploaderName: uploaderName || "DIU Student",
      uploaderEmail,
      createdAt: Date.now(),
      isPasswordProtected: false,
      allowDownload: true,
      status: "approved",
      views: 0,
      downloads: 0,
    };

    if (courseTitle) newNote.courseTitle = courseTitle;
    if (semester) newNote.semester = semester;
    if (topic) newNote.topic = topic;
    if (description) newNote.description = description;
    if (uploaderStudentId) newNote.uploaderStudentId = uploaderStudentId;

    await saveNoteToDb(newNote);

    return {
      success: true,
      message: "Hand note verified & uploaded to Google Drive successfully!",
      note: sanitizeNote(newNote),
    };
  } catch (err: any) {
    console.error("Error in uploadNoteAction:", err);
    return {
      success: false,
      error: err.message || "Failed to upload note to Google Drive.",
    };
  }
}
