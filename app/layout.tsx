import type { Metadata } from "next";
import { Instrument_Serif, Manrope, Young_Serif } from "next/font/google";
import "./globals.css";

/* Body, UI, buttons, navigation and forms. */
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

/* Display headings, page titles and the BeeHills wordmark. */
const youngSerif = Young_Serif({
  variable: "--font-young-serif",
  subsets: ["latin"],
  weight: "400",
});

/* Italic heading accents and editorial numbering. */
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
});

export const metadata: Metadata = {
  title: {
    default: "BeeHills — Pure beeswax candles from the Western Ghats",
    template: "%s · BeeHills",
  },
  description:
    "Hand-poured beeswax candles made from raw Western Ghats beeswax, cold-pressed coconut oil and a 100% natural cotton wick.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      className={`${manrope.variable} ${youngSerif.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
