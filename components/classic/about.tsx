import { getBio, getSettings } from "@/lib/cms-loader";
import { getCopy } from "@/lib/site-copy";
import { AnimatedSection } from "@/components/animated-section";
import { SectionHeader } from "@/components/classic/section-header";

/** "Label: detail" achievements get their label emphasised. */
function splitAchievement(text: string) {
  const idx = text.indexOf(":");
  if (idx > 0 && idx < 40) {
    return { label: text.slice(0, idx), detail: text.slice(idx + 1).trim() };
  }
  return { label: null, detail: text };
}

export async function ClassicAbout() {
  const [bio, settings] = await Promise.all([getBio(), getSettings()]);
  const copy = getCopy(settings);

  if (!bio) {
    return <div>Bio data not available</div>;
  }

  const achievements = bio.keyAchievements ?? [];

  return (
    <section id="about" className="relative scroll-mt-24 px-6 py-16 md:py-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-14">
        <SectionHeader index="01" label="About" title={copy.aboutTitle} />

        <div className="grid gap-14 md:grid-cols-12">
          <AnimatedSection animation="fade-up" className="md:col-span-6 md:sticky md:top-28 md:self-start">
            <div className="space-y-5 text-lg leading-[1.8] text-foreground/75">
              {bio.about
                .split(/\n\s*\n/)
                .filter((p) => p.trim())
                .map((p, i) => (
                  <p key={i}>{p.trim()}</p>
                ))}
            </div>
          </AnimatedSection>

          {achievements.length > 0 && (
            <AnimatedSection
              animation="fade-up"
              delay={150}
              className="md:col-span-6"
            >
              <h3 className="label-mono mb-4">{copy.highlightsLabel}</h3>
              <ol className="border-t hairline">
                {achievements.map((a, i) => {
                  const { label, detail } = splitAchievement(a);
                  return (
                    <li
                      key={i}
                      className="group grid grid-cols-[2.5rem_1fr] gap-2 border-b hairline py-4 transition-colors hover:bg-primary/[0.04]"
                    >
                      <span className="font-mono text-xs text-foreground/35 pt-0.5 group-hover:text-primary transition-colors">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <p className="text-sm leading-relaxed text-foreground/70">
                        {label && (
                          <span className="font-semibold text-foreground">
                            {label}.{" "}
                          </span>
                        )}
                        {detail}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </AnimatedSection>
          )}
        </div>
      </div>
    </section>
  );
}
