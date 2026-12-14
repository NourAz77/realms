import type { Metadata } from "next";
import { Cinzel, EB_Garamond, Pirata_One, Pixelify_Sans, Silkscreen } from "next/font/google";
import { getBio, getEducation, getExperiences, getProjects, getSettings, getWorld } from "@/lib/cms-loader";
import { buildGameData } from "@/lib/chronicle/game/data";
import { GamesPreview } from "@/components/chronicle/games-preview";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" });
const garamond = EB_Garamond({ subsets: ["latin"], variable: "--font-garamond" });
const pirata = Pirata_One({ subsets: ["latin"], weight: "400", variable: "--font-pirata" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: "400", variable: "--font-silkscreen" });

export const metadata: Metadata = {
  title: "Chronicle · Trials and bosses",
  robots: { index: false, follow: false },
};

export default async function GamesPage() {
  const [bio, experiences, education, projects, settings, world] = await Promise.all([getBio(), getExperiences(), getEducation(), getProjects(), getSettings(), getWorld()]);
  const data = buildGameData(bio, experiences, education, projects, settings, world);
  return (
    <div className={`${cinzel.variable} ${garamond.variable} ${pirata.variable} ${pixel.variable} ${silkscreen.variable}`}>
      <GamesPreview data={data} />
    </div>
  );
}
