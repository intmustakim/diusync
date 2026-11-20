/**
 * Friendly Error Handler for DIUSync
 * Converts any Firebase, network, or server error into clean, user-friendly messages.
 * Prevents raw technical error codes or stack traces from ever showing to users.
 */

export function getFriendlyErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (!error) return fallback;

  const raw =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : error instanceof Error
        ? error.message
        : typeof error === "string"
          ? error
          : String(error);

  const lower = raw.toLowerCase();

  // 1. Firebase Authentication Errors
  if (lower.includes("auth/invalid-credential") || lower.includes("auth/wrong-password") || lower.includes("wrong password")) {
    return "Incorrect email or password. Please verify your credentials.";
  }
  if (lower.includes("auth/user-not-found") || lower.includes("user not found")) {
    return "No account exists with this email address.";
  }
  if (lower.includes("auth/email-already-in-use") || lower.includes("email already in use")) {
    return "This email is already registered. Please log in or use another email.";
  }
  if (lower.includes("auth/invalid-email") || lower.includes("invalid email")) {
    return "Please enter a valid email address.";
  }
  if (lower.includes("auth/weak-password") || lower.includes("weak password")) {
    return "Password is too weak. Please use at least 6 characters.";
  }
  if (lower.includes("auth/user-disabled")) {
    return "This account has been disabled. Please contact campus support.";
  }
  if (lower.includes("auth/too-many-requests")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (lower.includes("auth/popup-closed-by-user") || lower.includes("popup-closed")) {
    return "Sign-in cancelled. Please complete the Google sign-in prompt.";
  }
  if (lower.includes("auth/popup-blocked")) {
    return "Sign-in popup was blocked. Please allow popups in your browser settings.";
  }
  if (lower.includes("auth/cancelled-popup-request")) {
    return "Sign-in was interrupted. Please try again.";
  }
  if (lower.includes("auth/requires-recent-login")) {
    return "For security, please log out and sign in again before continuing.";
  }
  if (lower.includes("auth/network-request-failed")) {
    return "Network connection problem. Please check your internet connection.";
  }
  if (lower.includes("auth/internal-error")) {
    return "Sign-in was interrupted. Please ensure popups and third-party cookies are allowed in your browser.";
  }
  if (lower.includes("auth/unauthorized-domain")) {
    return "This domain is not authorized for authentication. Please access via an approved domain.";
  }
  if (lower.includes("auth/api-key-not-valid") || lower.includes("invalid-api-key")) {
    return "Authentication is currently unavailable. Please contact the administrator.";
  }

  // 2. Firebase Database & Storage Permissions
  if (lower.includes("permission_denied") || lower.includes("permission denied") || lower.includes("unauthorized")) {
    return "You do not have permission to access or modify this resource.";
  }
  if (lower.includes("disconnected") || lower.includes("client is offline")) {
    return "Connection interrupted. Reconnecting...";
  }
  if (lower.includes("storage/quota-exceeded")) {
    return "Storage capacity limit reached. Please contact support.";
  }
  if (lower.includes("storage/unauthenticated") || lower.includes("storage/unauthorized")) {
    return "Please sign in to upload files.";
  }
  if (lower.includes("storage/retry-limit-exceeded")) {
    return "Upload timed out. Please check your network and try again.";
  }

  // 3. Network & Connection
  if (
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("timeout") ||
    lower.includes("econnrefused") ||
    lower.includes("err_internet_disconnected")
  ) {
    return "Unable to reach server. Please check your internet connection and try again.";
  }

  // 4. Clean up any raw technical JSON or bracketed outputs
  if (raw.startsWith("{") || raw.startsWith("[") || lower.includes("firebaseerror")) {
    return fallback;
  }

  // If already a clean human-readable sentence, return it
  if (raw.length < 120 && !raw.includes("at ") && !raw.includes("http")) {
    return raw;
  }

  return fallback;
}
