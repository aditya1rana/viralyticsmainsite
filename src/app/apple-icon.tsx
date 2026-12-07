import { appIcon } from "@/lib/og/appIcon";

// The iOS home-screen icon (iOS rounds the corners itself).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return appIcon({ size: 180, inset: 0.16, radius: 0 });
}
