import ClassicHero from "@/components/classic/hero";
import { ClassicAbout } from "@/components/classic/about";
import { ClassicExperience } from "@/components/classic/experience";
import { ClassicProjects } from "@/components/classic/projects";
import { ClassicSkills } from "@/components/classic/skills";
import { ClassicContact } from "@/components/classic/contact";

export const runtime = "edge";

export default function ClassicPage() {
  return (
    <>
      <ClassicHero />
      <ClassicAbout />
      <ClassicExperience />
      <ClassicProjects />
      <ClassicSkills />
      <ClassicContact />
    </>
  );
}
