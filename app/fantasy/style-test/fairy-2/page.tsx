import type { Metadata } from "next";
import { Cinzel, EB_Garamond, Pirata_One, Pixelify_Sans, Silkscreen } from "next/font/google";
import { FairyConcepts } from "@/components/chronicle/fairy-concepts";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" });
const garamond = EB_Garamond({ subsets: ["latin"], variable: "--font-garamond" });
const pirata = Pirata_One({ subsets: ["latin"], weight: "400", variable: "--font-pirata" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: "400", variable: "--font-silkscreen" });

export const metadata: Metadata = {
  title: "Chronicle · Safa, hand-drawn",
  robots: { index: false, follow: false },
};

export default function SafaHandDrawnPage() {
  return (
    <div className={`${cinzel.variable} ${garamond.variable} ${pirata.variable} ${pixel.variable} ${silkscreen.variable}`}>
      <FairyConcepts trial="hand" />
    </div>
  );
}
