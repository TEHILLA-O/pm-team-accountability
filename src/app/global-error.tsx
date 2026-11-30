"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#efeae1", color: "#1c2b2e", fontFamily: "Georgia, serif" }}>
        <main style={{ maxWidth: 480, margin: "4rem auto", padding: "2rem", background: "#fffcf7", borderRadius: 24 }}>
          <p style={{ letterSpacing: "0.14em", fontSize: 12, textTransform: "uppercase" }}>Something went wrong</p>
          <h1 style={{ fontSize: 40, lineHeight: 1.1 }}>The studio could not load.</h1>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>Try again in a moment. Your saved notes stay where they were.</p>
          <button type="button" onClick={() => reset()} style={{ marginTop: 24, minHeight: 44, borderRadius: 999, border: 0, padding: "0 16px", background: "#14343a", color: "#f4efe6" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
