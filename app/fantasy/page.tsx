import type { Metadata } from "next";
import { Cinzel, EB_Garamond, Pirata_One, Pixelify_Sans, Silkscreen } from "next/font/google";
import { getBio, getEducation, getExperiences, getProjects, getSettings, getWorld } from "@/lib/cms-loader";
import { buildGameData } from "@/lib/chronicle/game/data";
import { ChronicleGame } from "@/components/chronicle/game";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" });
const garamond = EB_Garamond({ subsets: ["latin"], variable: "--font-garamond" });
const pirata = Pirata_One({ subsets: ["latin"], weight: "400", variable: "--font-pirata" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: "400", variable: "--font-silkscreen" });

// read the CMS on every visit (like /classic), so admin edits show up without a redeploy
export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  const bio = await getBio();
  return {
    title: `The Chronicle · ${bio?.name ?? "Portfolio"}`,
    description: "A playable portfolio: walk the road of the career, talk to its people and read the chronicle.",
    // the home page now; /classic stays the plain, fully indexable version of the same content
    robots: { index: true, follow: true },
  };
}

export default async function FantasyPage() {
  const [bio, experiences, education, projects, settings, world] = await Promise.all([
    getBio(),
    getExperiences(),
    getEducation(),
    getProjects(),
    getSettings(),
    getWorld(),
  ]);
  const data = buildGameData(bio, experiences, education, projects, settings, world);
  return (
    <div className={`${cinzel.variable} ${garamond.variable} ${pirata.variable} ${pixel.variable} ${silkscreen.variable}`}>
      <ChronicleGame data={data} />
    </div>
  );
}
