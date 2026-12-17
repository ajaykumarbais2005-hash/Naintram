import { ImageResponse } from "next/og";

export const alt = "NAINTRAM — Wear it. Glow in it.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "72px 88px",
          background: "#381A27",
          color: "#F7E4E9",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              color: "#E7A9BA",
              fontFamily: "Arial, sans-serif",
              fontSize: 28,
              letterSpacing: 6,
            }}
          >
            NAINTRAM
          </div>
          <div style={{ fontSize: 78, lineHeight: 1.05 }}>
            Wear it. Glow in it.
          </div>
          <div
            style={{
              color: "#F7E4E9",
              fontFamily: "Arial, sans-serif",
              fontSize: 30,
            }}
          >
            Unisex fashion and skincare, made for every body.
          </div>
        </div>
        <div
          style={{
            width: 280,
            height: 280,
            borderRadius: 140,
            background: "#E7A9BA",
            border: "18px solid #6E2D40",
          }}
        />
      </div>
    ),
    size
  );
}
