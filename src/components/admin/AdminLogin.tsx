import { useState } from "react";
import { Lock } from "lucide-react";
import { adminAuth } from "@/lib/auth";
import { AdminButton, Field } from "./ui";

/** Turns raw sign-in failures into plain, readable messages. */
function friendlyMessage(error: unknown): string {
  const raw =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : error instanceof Error
        ? error.message
        : String(error);

  if (raw.includes("api-key-not-valid") || raw.includes("invalid-api-key")) {
    return "Sign in is not set up correctly yet. Please contact the site owner.";
  }
  if (raw.includes("invalid-credential") || raw.includes("wrong-password")) {
    return "Incorrect email or password.";
  }
  if (raw.includes("user-not-found")) return "No account found with that email.";
  if (raw.includes("invalid-email")) return "Please enter a valid email address.";
  if (raw.includes("missing-password")) return "Please enter your password.";
  if (raw.includes("too-many-requests")) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  if (raw.includes("network-request-failed")) {
    return "Connection problem. Check your internet and try again.";
  }
  if (raw.includes("user-disabled")) return "This account has been disabled.";
  return "Sign in failed. Please try again.";
}

export function AdminLogin({ denied, uid }: { denied?: boolean; uid?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await adminAuth.signIn(email.trim(), password);
    } catch (error) {
      setMessage(friendlyMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-8 shadow-[var(--shadow-lift)]">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Lock className="h-5 w-5" />
        </span>
        <h1 className="mt-5 text-xl font-bold">Administrative Access</h1>
        <p className="mt-1 text-sm text-muted-foreground">Authorised staff only.</p>

        {denied ? (
          <div className="mt-4 space-y-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            <p>Access denied. This account is not authorised as an administrator.</p>
            {uid ? (
              <div className="space-y-2 text-foreground">
                <p className="text-xs">
                  To authorise it, add this account ID to the administrator list in
                  your database (under <span className="font-mono">admins</span>, key
                  = the ID below, value = <span className="font-mono">true</span>).
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 overflow-x-auto rounded bg-background px-2 py-1 font-mono text-xs">
                    {uid}
                  </code>
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard.writeText(uid)}
                    className="rounded border border-border bg-card px-2 py-1 text-xs font-semibold"
                  >
                    Copy
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <form
          className="mt-6 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <Field label="Email" value={email} onChange={setEmail} type="email" />
          <Field
            label="Password"
            value={password}
            onChange={setPassword}
            type="password"
          />
          {message ? (
            <p
              role="alert"
              className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
            >
              {message}
            </p>
          ) : null}
          <AdminButton type="submit" disabled={busy}>
            {busy ? "Signing in..." : "Sign In"}
          </AdminButton>
        </form>

        {denied ? (
          <button
            onClick={() => adminAuth.signOut()}
            className="mt-4 block text-xs font-semibold text-primary"
          >
            Sign out
          </button>
        ) : null}
      </div>
    </div>
  );
}
