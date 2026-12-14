import { getBio, getSettings } from "@/lib/cms-loader";
import { AnimatedSection } from "@/components/animated-section";
import { ContactForm } from "@/components/contact-form";
import { SectionHeader } from "@/components/classic/section-header";
import { CopyEmail } from "@/components/classic/live-bits";
import { getCopy } from "@/lib/site-copy";

const SOCIAL_LABELS: Record<string, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  twitter: "X / Twitter",
};

export async function ClassicContact() {
  const [bio, settings] = await Promise.all([getBio(), getSettings()]);
  const copy = getCopy(settings);

  if (!bio) {
    return <section>Contact data not available</section>;
  }

  // Settings are optional: fall back to the links stored on the bio so a
  // missing cms:settings key doesn't blank out this section.
  const socials: Record<string, string> = settings?.socials ?? {
    github: bio.github,
    linkedin: bio.linkedin,
    twitter: bio.twitter ?? "",
  };
  const email = settings?.contactEmail || bio.email;

  return (
    <section id="contact" className="relative scroll-mt-24 px-6 py-16 md:py-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-14">
        <SectionHeader index="05" label="Contact" title={copy.contactTitle} />

        <AnimatedSection animation="fade-up">
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={`mailto:${email}`}
              className="group text-[clamp(1.5rem,4.5vw,3.25rem)] font-semibold tracking-tight break-all"
            >
              <span className="bg-linear-to-r from-foreground to-foreground bg-clip-text text-transparent transition-colors group-hover:from-primary group-hover:to-hot">
                {email}
              </span>
            </a>
            <CopyEmail email={email} />
          </div>
        </AnimatedSection>

        <div className="grid gap-14 md:grid-cols-12">
          <AnimatedSection animation="fade-up" delay={100} className="md:col-span-7">
            <div className="hud p-5 md:p-6">
              <ContactForm email={email} />
            </div>
          </AnimatedSection>

          <AnimatedSection animation="fade-up" delay={200} className="md:col-span-5">
            <h3 className="label-mono mb-4">{copy.contactElsewhereLabel}</h3>
            <ul className="border-t hairline">
              {Object.entries(socials)
                .filter(([, url]) => url)
                .map(([platform, url]) => (
                  <li key={platform}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-4 border-b hairline py-4"
                    >
                      <span className="font-medium transition-colors group-hover:text-primary">
                        {SOCIAL_LABELS[platform] ?? platform}
                      </span>
                      <span className="flex items-center gap-3 font-mono text-xs text-foreground/45">
                        <span className="hidden sm:inline truncate max-w-[14rem]">
                          {url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                        </span>
                        <span className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary">
                          ↗
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
            </ul>
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
}
