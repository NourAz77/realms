import { getBio, getSettings } from "@/lib/cms-loader";
import { getCopy } from "@/lib/site-copy";
import { AnimatedSection } from "@/components/animated-section";
import { SectionHeader } from "@/components/classic/section-header";
import type { Bio } from "@/lib/kv-types";

const LEVELS: Record<string, number> = {
  expert: 3,
  advanced: 2,
  proficient: 2,
  intermediate: 1,
};

const CATEGORY_LABELS: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  databases: "Data",
  devops: "DevOps",
  aiml: "AI & Data",
  mobile: "Mobile",
  tools: "Tools",
  methodologies: "Practice",
};

type Row = { key: string; label: string; items: Array<{ name: string; level: number }> };

/** Flatten `{ frontend: { expert: [...], advanced: [...] }, tools: [...] }` into rows. */
function toRows(skills: Bio["skills"]): Row[] {
  const rows: Row[] = [];
  for (const [key, value] of Object.entries(skills ?? {})) {
    const label = CATEGORY_LABELS[key];
    if (!label || !value) continue; // skip flat top-level level buckets
    const items: Row["items"] = [];
    const seen = new Set<string>();
    const add = (name: string, level: number) => {
      if (seen.has(name)) return;
      seen.add(name);
      items.push({ name, level });
    };
    if (Array.isArray(value)) {
      value.forEach((n) => add(n, 2));
    } else {
      for (const [lvl, names] of Object.entries(value)) {
        (names as string[] | undefined)?.forEach((n) => add(n, LEVELS[lvl] ?? 2));
      }
    }
    items.sort((a, b) => b.level - a.level);
    if (items.length) rows.push({ key, label, items });
  }
  return rows;
}

function Meter({ level }: { level: number }) {
  return (
    <span className="meter" aria-hidden>
      {[1, 2, 3].map((n) => (
        <i key={n} {...(n <= level ? { "data-on": "" } : {})} />
      ))}
    </span>
  );
}

const LEVEL_NAMES = ["", "Working", "Advanced", "Expert"];

export async function ClassicSkills() {
  const [bio, settings] = await Promise.all([getBio(), getSettings()]);
  const copy = getCopy(settings);

  if (!bio) {
    return <div>Skills data not available</div>;
  }

  const rows = toRows(bio.skills);

  return (
    <section id="skills" className="relative scroll-mt-24 px-6 py-16 md:py-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-14">
        <SectionHeader
          index="04"
          label="Toolkit"
          title={copy.toolkitTitle}
          aside={
            <div className="flex flex-wrap gap-4">
              {[3, 2, 1].map((l) => (
                <span key={l} className="label-mono flex items-center gap-2">
                  <Meter level={l} /> {LEVEL_NAMES[l]}
                </span>
              ))}
            </div>
          }
        />

        <div className="border-t hairline">
          {rows.map((row, i) => (
            <AnimatedSection key={row.key} animation="fade-up" delay={i * 60}>
              <div className="grid gap-4 border-b hairline py-6 md:grid-cols-12 md:items-baseline">
                <h3 className="label-mono md:col-span-2">
                  <span className="text-foreground/30">{String(i + 1).padStart(2, "0")}</span>{" "}
                  <span className="text-foreground/80">{row.label}</span>
                </h3>
                <ul className="flex flex-wrap gap-2 md:col-span-10">
                  {row.items.map((item) => (
                    <li
                      key={item.name}
                      title={LEVEL_NAMES[item.level]}
                      className="chip-glow group flex items-center gap-2.5 rounded-md border hairline bg-card/40 px-3 py-1.5 text-sm transition-colors hover:border-primary/60 hover:text-primary"
                    >
                      {item.name}
                      <Meter level={item.level} />
                      <span className="sr-only">({LEVEL_NAMES[item.level]})</span>
                    </li>
                  ))}
                </ul>
              </div>
            </AnimatedSection>
          ))}
        </div>
      </div>
    </section>
  );
}
