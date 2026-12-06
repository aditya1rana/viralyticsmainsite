import { Funnel_Display, Funnel_Sans } from "next/font/google";

// The clipper side (earn site, dashboards, client portal) uses Funnel; the brand site keeps Archivo
// and Instrument Sans. Loaded here, not in the root layout, so brand pages never fetch these.
const display = Funnel_Display({ variable: "--font-funnel-display", subsets: ["latin"], display: "swap" });
const text = Funnel_Sans({ variable: "--font-funnel-text", subsets: ["latin"], display: "swap" });

/** Put on the outermost element of a clipper-side layout. */
export const clipperType = `${display.variable} ${text.variable} vx-type`;
