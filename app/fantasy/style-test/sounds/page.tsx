import type { Metadata } from "next";
import { Cinzel, EB_Garamond, Pirata_One, Pixelify_Sans, Silkscreen } from "next/font/google";
import { SoundLab } from "@/components/chronicle/sound-lab";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" });
const garamond = EB_Garamond({ subsets: ["latin"], variable: "--font-garamond" });
const pirata = Pirata_One({ subsets: ["latin"], weight: "400", variable: "--font-pirata" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: "400", variable: "--font-silkscreen" });

export const metadata: Metadata = {
  title: "Chronicle · Sound samples",
  robots: { index: false, follow: false },
};

export default function SoundsPage() {
  return (
    <div className={`${cinzel.variable} ${garamond.variable} ${pirata.variable} ${pixel.variable} ${silkscreen.variable}`}>
      <SoundLab />
    </div>
  );
}
