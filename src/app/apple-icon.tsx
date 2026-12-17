import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#381A27",
        }}
      >
        <div
          style={{
            width: 120,
            height: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 60,
            background: "#E7A9BA",
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 29,
              border: "5px solid #F7E4E9",
              background: "#381A27",
            }}
          />
        </div>
      </div>
    ),
    size
  );
}
