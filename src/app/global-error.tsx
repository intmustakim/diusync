"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          margin: 0,
          padding: 24,
          fontFamily: "system-ui, -apple-system, sans-serif",
          background: "#0e0e0d",
          color: "#f3f3f0",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: 420 }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>
            DIU Sync is recovering
          </h2>
          <p style={{ fontSize: 14, color: "#9b9b95", marginBottom: 20 }}>
            A temporary rendering issue occurred. Reload to restore the app.
          </p>
          <button
            type="button"
            onClick={() => {
              try {
                reset();
              } catch {
                window.location.reload();
              }
            }}
            style={{
              height: 40,
              padding: "0 18px",
              borderRadius: 10,
              border: 0,
              background: "#f3f3f0",
              color: "#0e0e0d",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  );
}
