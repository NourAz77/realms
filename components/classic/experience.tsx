import { getEducation, getExperiences, getSettings } from "@/lib/cms-loader";
import { getCopy } from "@/lib/site-copy";
import { AnimatedSection } from "@/components/animated-section";
import { SectionHeader } from "@/components/classic/section-header";

const TYPE_LABELS: Record<string, string> = {
  fulltime: "Full-time",
  parttime: "Part-time",
  contract: "Contract",
  freelance: "Freelance",
  intern: "Internship",
};

const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" });

function parse(date?: string | null) {
  if (!date) return null;
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "Apr 2026 — Present" */
function period(start?: string | null, end?: string | null, current?: boolean) {
  const s = parse(start);
  const e = parse(end);
  return `${s ? monthFmt.format(s) : "?"} — ${current || !e ? "Present" : monthFmt.format(e)}`;
}

/** LinkedIn-style inclusive duration: "2 yrs 4 mos" */
function duration(start?: string | null, end?: string | null, current?: boolean) {
  const s = parse(start);
  const e = current || !end ? new Date() : parse(end);
  if (!s || !e) return "";
  const months =
    (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + 1;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y && `${y} yr${y > 1 ? "s" : ""}`, m && `${m} mo${m > 1 ? "s" : ""}`]
    .filter(Boolean)
    .join(" ");
}

export async function ClassicExperience() {
  const [experiences, education, settings] = await Promise.all([
    getExperiences(),
    getEducation(),
    getSettings(),
  ]);
  const copy = getCopy(settings);
  const visible = experiences.filter((e) => e.showOnSite !== false);

  if (visible.length === 0) return null;

  return (
    <section id="experience" className="relative scroll-mt-24 px-6 py-16 md:py-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-14">
        <SectionHeader index="02" label="Experience" title={copy.experienceTitle} />

        <ol className="relative">
          {/* Timeline spine */}
          <span
            aria-hidden
            className="absolute left-[5px] top-2 bottom-2 w-px bg-linear-to-b from-primary via-foreground/15 to-transparent md:left-[calc(25%+5px)]"
          />
          {visible.map((exp, i) => (
            <li key={exp.id}>
              <AnimatedSection animation="fade-up" delay={i * 60}>
                <article className="group relative grid gap-4 pb-12 pl-8 md:grid-cols-4 md:gap-10 md:pl-0">
                  {/* Period column */}
                  <div className="md:pr-8 md:text-right">
                    <p className="font-mono text-xs uppercase tracking-[0.12em] text-foreground/70">
                      {period(exp.startDate, exp.endDate, exp.current)}
                    </p>
                    <p className="mt-1 font-mono text-xs text-foreground/40">
                      {duration(exp.startDate, exp.endDate, exp.current)}
                    </p>
                    {exp.note && (
                      <p className="mt-2 text-xs italic leading-relaxed text-foreground/50">{exp.note}</p>
                    )}
                  </div>

                  {/* Node on the spine */}
                  <span
                    aria-hidden
                    className={`led absolute left-[2px] top-1.5 !h-2 !w-2 md:left-[calc(25%+2px)] ${
                      exp.current ? "led-live led-pulse" : "led-off group-hover:!bg-primary"
                    }`}
                  />

                  <div className="space-y-4 md:col-span-3 md:pl-6">
                    <div>
                      <h3 className="text-2xl font-semibold tracking-tight md:text-3xl">
                        {exp.position}
                      </h3>
                      <p className="mt-1 text-lg">
                        <span className="text-foreground/40">@ </span>
                        {exp.link ? (
                          <a
                            href={exp.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-linear-to-r from-primary to-hot bg-clip-text font-medium text-transparent hover:opacity-80"
                          >
                            {exp.company} <span className="text-foreground/40">↗</span>
                          </a>
                        ) : (
                          <span className="bg-linear-to-r from-primary to-hot bg-clip-text font-medium text-transparent">
                            {exp.company}
                          </span>
                        )}
                      </p>
                      <p className="label-mono mt-2">
                        {[exp.location, TYPE_LABELS[exp.type]].filter(Boolean).join(" · ")}
                      </p>
                    </div>

                    {exp.description && (
                      <p className="max-w-2xl leading-relaxed text-foreground/70">
                        {exp.description}
                      </p>
                    )}

                    {exp.achievements?.length > 0 && (
                      <ul className="max-w-2xl space-y-2">
                        {exp.achievements.map((a) => (
                          <li key={a} className="flex gap-3 text-sm leading-relaxed text-foreground/70">
                            <span className="mt-[0.45em] text-[8px] text-primary">▶</span>
                            <span>{a}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {exp.technologies?.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5 pt-1">
                        {exp.technologies.map((t) => (
                          <li
                            key={t}
                            className="chip-glow rounded border hairline px-2 py-1 font-mono text-[11px] text-foreground/70 transition-[border-color,box-shadow] hover:border-primary/50"
                          >
                            {t}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              </AnimatedSection>
            </li>
          ))}
        </ol>

        {education.length > 0 && (
          <AnimatedSection animation="fade-up">
            <h3 className="label-mono mb-4">{copy.educationLabel}</h3>
            <ul className="hud divide-y divide-foreground/10 px-4">
              {education.map((ed) => {
                const school = ed.school || ed.institution;
                const s = parse(ed.startDate);
                const e = parse(ed.endDate);
                return (
                  <li key={ed.id} className="grid gap-1 py-4 md:grid-cols-4 md:gap-10">
                    <span className="font-mono text-xs uppercase tracking-[0.12em] text-foreground/50 md:pr-8 md:text-right">
                      {s?.getFullYear()} — {e?.getFullYear() ?? "Present"}
                    </span>
                    <div className="md:col-span-3 md:pl-6">
                      <p className="font-medium">
                        {ed.degree}
                        {ed.field && <span className="text-foreground/60"> · {ed.field}</span>}
                      </p>
                      <p className="text-sm text-foreground/55">
                        {ed.url ? (
                          <a
                            href={ed.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-primary transition-colors"
                          >
                            {school} ↗
                          </a>
                        ) : (
                          school
                        )}
                        {ed.location && <> · {ed.location}</>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </AnimatedSection>
        )}
      </div>
    </section>
  );
}
