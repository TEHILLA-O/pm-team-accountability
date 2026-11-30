import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#14343a",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          color: "#f4efe6",
        }}
      >
        <div style={{ fontSize: 24, letterSpacing: 4, color: "#9ec3bf" }}>NORTHLINE STUDIO</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 68, lineHeight: 1.05 }}>Team Accountability and Follow up</div>
          <div style={{ marginTop: 24, fontSize: 30, color: "#c5ddd9" }}>Kind notes when a date needs a hand.</div>
        </div>
      </div>
    ),
    size,
  );
}
