import type { Metadata } from "next";
import { Cinzel, EB_Garamond, Pixelify_Sans, Silkscreen } from "next/font/google";
import { MusicTestPage } from "@/components/chronicle/music-test";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" });
const garamond = EB_Garamond({ subsets: ["latin"], variable: "--font-garamond" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: "400", variable: "--font-silkscreen" });

export const metadata: Metadata = {
  title: "Chronicle · Test settings",
  robots: { index: false, follow: false },
};

export default function MusicPage() {
  return (
    <div className={`${cinzel.variable} ${garamond.variable} ${pixel.variable} ${silkscreen.variable}`}>
      <MusicTestPage />
    </div>
  );
}
