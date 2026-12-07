import { appIcon } from "@/lib/og/appIcon";

// App icons for the installed web app. "Maskable" keeps the mark inside the safe zone Android crops
// to a circle.
const ICONS: Record<string, { size: number; inset: number; radius: number }> = {
  "192.png": { size: 192, inset: 0.16, radius: 0.22 },
  "512.png": { size: 512, inset: 0.16, radius: 0.22 },
  "maskable-512.png": { size: 512, inset: 0.26, radius: 0 },
};

export function generateStaticParams() {
  return Object.keys(ICONS).map((file) => ({ file }));
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const icon = ICONS[(await params).file];
  if (!icon) return new Response("Not found", { status: 404 });
  return appIcon(icon);
}
