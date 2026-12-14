import Link from "next/link";
import { getBio, getSettings } from "@/lib/cms-loader";
import { getCopy } from "@/lib/site-copy";
import { AnimatedSection } from "@/components/animated-section";
import AnimatedGradientName from "@/components/animated-gradient-name";
import { LocalTime, RoleTicker } from "@/components/classic/live-bits";

const ClassicHero = async () => {
  const [bio, settings] = await Promise.all([getBio(), getSettings()]);
  const copy = getCopy(settings);

  if (!bio) {
    return <div>Bio data not available</div>;
  }

  const [firstName, ...lastNameArr] = bio.name.split(" ");
  const lastName = lastNameArr.join(" ");

  const roles = bio.targetRoles?.length
    ? bio.targetRoles
    : bio.title.split(/[|,]/).map((r) => r.trim()).filter(Boolean);

  // Only shown when set explicitly in the CMS.
  const core = bio.coreStack?.filter(Boolean);

  const spec: Array<[string, string | undefined]> = [
    ["Based in", bio.location],
    [
      "Experience",
      bio.yearsOfExperience ? `${bio.yearsOfExperience}+ years` : undefined,
    ],
    ["Core stack", core?.length ? core.join(" · ") : undefined],
    ["Speaks", bio.languages?.map((l) => l.language).join(", ")],
  ];

  const stats = bio.stats ?? [];

  return (
    <section className="relative px-6 pt-16 pb-8 md:pt-24">
      <div className="mx-auto max-w-6xl">
        {/* Status line */}
        <AnimatedSection animation="fade-down">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 label-mono">
            <span className="flex items-center gap-2 text-foreground/80">
              <span className="led led-live led-pulse" />
              {bio.availability ?? "Available"}
            </span>
            {bio.location && (
              <span className="flex items-center gap-2">
                {bio.location} <span className="text-foreground/25">/</span>
                <LocalTime timeZone={bio.timeZone || "Africa/Tunis"} />
              </span>
            )}
          </div>
        </AnimatedSection>

        <div className="mt-8 grid gap-12 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8 flex flex-col gap-6">
            <AnimatedSection animation="fade-up">
              <h1 className="neon-text font-semibold leading-[0.88] tracking-[-0.05em] text-[clamp(4.25rem,15vw,9.5rem)]">
                <span className="block">
                  <AnimatedGradientName text={firstName} />
                </span>
                <span className="block">
                  <AnimatedGradientName text={lastName} />
                </span>
              </h1>
            </AnimatedSection>

            <AnimatedSection animation="fade-up" delay={120} className="mt-2">
              <RoleTicker roles={roles} prompt={copy.prompt} />
            </AnimatedSection>

            <AnimatedSection animation="fade-up" delay={200}>
              <p className="max-w-2xl text-lg leading-relaxed text-foreground/70">
                {bio.intro}
              </p>
            </AnimatedSection>

            <AnimatedSection animation="fade-up" delay={280}>
              <div className="flex flex-wrap gap-3">
                <Link href="#projects" className="btn-signal">
                  View selected work <span aria-hidden>→</span>
                </Link>
                <Link href="#contact" className="btn-ghost">
                  Get in touch
                </Link>
              </div>
            </AnimatedSection>
          </div>

          {/* Spec sheet */}
          <AnimatedSection
            animation="fade-left"
            delay={300}
            className="md:col-span-4"
          >
            <dl className="hud divide-y divide-foreground/10 px-4">
              {spec
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-6 py-3">
                    <dt className="label-mono shrink-0">{k}</dt>
                    <dd className="text-right text-sm text-foreground/85">{v}</dd>
                  </div>
                ))}
            </dl>
          </AnimatedSection>
        </div>

        {/* Stats strip */}
        {stats.length > 0 && (
          <AnimatedSection animation="fade-up" delay={360}>
            <dl className="hud mt-16 grid grid-cols-2 md:grid-cols-4">
              {stats.map((stat, i) => (
                <div
                  key={stat.label}
                  className={[
                    "group hairline px-4 py-6 md:px-6",
                    "transition-colors hover:bg-primary/[0.04]",
                    // rules: between columns, and between the two mobile rows
                    i % 2 === 1 ? "border-l" : i > 0 ? "md:border-l" : "",
                    i >= 2 ? "border-t md:border-t-0" : "",
                  ].join(" ")}
                >

                  <dt className="label-mono">{stat.label}</dt>
                  <dd className="mt-2 text-4xl font-semibold tracking-tight tabular-nums transition-[color,text-shadow] group-hover:text-primary dark:group-hover:[text-shadow:0_0_18px_var(--primary)]">
                    {stat.value}
                  </dd>
                  {stat.description && (
                    <dd className="mt-1 text-xs text-foreground/50">
                      {stat.description}
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </AnimatedSection>
        )}
      </div>
    </section>
  );
};
export default ClassicHero;
