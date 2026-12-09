import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        flexDirection: "column",
        justifyContent: "center",
        padding: "88px",
        background: "linear-gradient(135deg, #f5f8f2 0%, #e2ece2 100%)",
        color: "#1b1d20",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", fontSize: 104, fontWeight: 700, letterSpacing: -7 }}>
        mindnest<span style={{ color: "#42684d" }}>.</span>
      </div>
      <div style={{ width: 120, height: 8, marginTop: 36, borderRadius: 8, background: "#42684d" }} />
      <div style={{ marginTop: 36, fontSize: 53, fontWeight: 500, letterSpacing: -2 }}>
        A place for your thoughts.
      </div>
    </div>,
    size,
  );
}
