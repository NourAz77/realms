import { AnimatedSection } from "@/components/animated-section";
import { ScrambleText } from "@/components/classic/scramble-text";

interface SectionHeaderProps {
  index: string;
  label: string;
  title: string;
  aside?: React.ReactNode;
}

/** `● [01] ABOUT ━━━━━━` rail followed by a large, decoding title. */
export function SectionHeader({ index, label, title, aside }: SectionHeaderProps) {
  return (
    <AnimatedSection animation="fade-up">
      <div className="flex items-center gap-3">
        <span className="led" />
        <span className="label-mono">
          <span className="text-primary">[{index}]</span> {label}
        </span>
        <span className="signal-rule" />
      </div>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <h2 className="text-4xl md:text-6xl font-semibold tracking-[-0.035em]">
          <ScrambleText text={title} />
        </h2>
        {aside}
      </div>
    </AnimatedSection>
  );
}
