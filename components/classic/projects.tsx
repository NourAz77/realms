import { getProjects, getSettings } from "@/lib/cms-loader";
import { getCopy } from "@/lib/site-copy";
import { AnimatedSection } from "@/components/animated-section";
import { SectionHeader } from "@/components/classic/section-header";

interface ClassicProjectsProps {
  /** Show every project instead of only the featured ones. */
  all?: boolean;
}

export async function ClassicProjects({ all = false }: ClassicProjectsProps) {
  const [projects, settings] = await Promise.all([getProjects(), getSettings()]);
  const copy = getCopy(settings);
  const list = all ? projects : projects.filter((p) => p.featured);

  if (list.length === 0) {
    return <section>No featured projects available</section>;
  }

  return (
    <section id="projects" className="relative scroll-mt-24 px-6 py-16 md:py-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-14">
        <SectionHeader
          index="03"
          label="Work"
          title={all ? copy.allWorkTitle : copy.workTitle}
          aside={
            <span className="label-mono">
              {String(list.length).padStart(2, "0")} entries
            </span>
          }
        />

        <div className="border-t hairline">
          {list.map((project, i) => {
            const stack = project.technologies?.length
              ? project.technologies
              : project.stack ?? [];
            const Title = project.link ? "a" : "span";

            return (
              <AnimatedSection key={project.id} animation="fade-up" delay={i * 80}>
                <article className="hud hud-hover group relative grid gap-8 border-b hairline px-2 py-10 md:grid-cols-12 md:px-4 md:py-14">
                  {/* Signal bar that lights up on hover */}
                  <span
                    aria-hidden
                    className="absolute left-0 top-0 h-px w-0 bg-linear-to-r from-primary to-hot transition-all duration-500 group-hover:w-full dark:shadow-[0_0_12px_var(--primary)]"
                  />

                  <div className="font-mono text-sm text-foreground/35 md:col-span-1 group-hover:text-primary transition-colors">
                    {String(i + 1).padStart(2, "0")}
                  </div>

                  <div className="space-y-5 md:col-span-7">
                    <div className="flex flex-wrap items-center gap-4">
                      <h3 className="text-3xl md:text-4xl font-semibold tracking-tight">
                        <Title
                          {...(project.link
                            ? { href: project.link, target: "_blank", rel: "noopener noreferrer" }
                            : {})}
                          className="transition-colors group-hover:text-primary"
                        >
                          {project.title}
                          {project.link && (
                            <span className="ml-2 inline-block text-foreground/30 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-primary">
                              ↗
                            </span>
                          )}
                        </Title>
                      </h3>
                      {project.status && (
                        <span className="label-mono flex items-center gap-2 rounded-full border hairline px-2.5 py-1">
                          <span
                            className={`led ${
                              project.status === "active"
                                ? "led-live led-pulse"
                                : project.status === "archived"
                                  ? "led-off"
                                  : ""
                            }`}
                          />
                          {project.status}
                        </span>
                      )}
                    </div>

                    <p className="max-w-xl leading-relaxed text-foreground/70">
                      {project.description}
                    </p>

                    {project.keyMetrics && project.keyMetrics.length > 0 && (
                      <ul className="flex flex-wrap gap-x-6 gap-y-2">
                        {project.keyMetrics.slice(0, 3).map((metric) => (
                          <li
                            key={metric}
                            className="flex items-center gap-2 font-mono text-xs text-foreground/70"
                          >
                            <span className="text-primary">▲</span>
                            {metric}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-6 md:col-span-4">
                    {project.roleAndImpact && (
                      <div>
                        <p className="label-mono mb-2">Role</p>
                        <p className="text-sm leading-relaxed text-foreground/75">
                          {project.roleAndImpact}
                        </p>
                      </div>
                    )}
                    {stack.length > 0 && (
                      <div>
                        <p className="label-mono mb-2">Stack</p>
                        <ul className="flex flex-wrap gap-1.5">
                          {stack.map((tech) => (
                            <li
                              key={tech}
                              className="chip-glow rounded border hairline px-2 py-1 font-mono text-[11px] text-foreground/70 transition-[border-color,box-shadow] group-hover:border-primary/40"
                            >
                              {tech}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </article>
              </AnimatedSection>
            );
          })}
        </div>
      </div>
    </section>
  );
}
