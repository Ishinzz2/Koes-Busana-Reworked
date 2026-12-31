import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function IkonApple() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#303d2b", padding: 18 }}>
        <svg width="144" height="144" viewBox="8 8 48 48">
          <path
            fill="#faf9f5"
            d="M15 14h15v3.5l-4 1V30l12.5-11.7-3.5-.8V14H49v3.5l-4.5 1.2L33 29.5l13 16 4 1V50H36.5v-3.3l2.5-.8-10.2-12.700L26 35.800v9.700l4 1V50H15v-3.500l4-1v-27l-4-1z"
          />
        </svg>
      </div>
    ),
    size
  );
}
