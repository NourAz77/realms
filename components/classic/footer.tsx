import Link from "next/link";
import { getBio, getSettings } from "@/lib/cms-loader";

const NAV = [
  // Real routes, so the links also work from the sub-pages
  { label: "About", href: "/classic#about" },
  { label: "Experience", href: "/classic/experience" },
  { label: "Work", href: "/classic/projects" },
  { label: "Toolkit", href: "/classic/skills" },
  { label: "Contact", href: "/classic/contact" },
];

export async function ClassicFooter() {
  const bio = await getBio();
  const settings = await getSettings();

  if (!bio) {
    return <footer>Footer data not available</footer>;
  }

  const socials: Record<string, string> = settings?.socials ?? {
    github: bio.github,
    linkedin: bio.linkedin,
    twitter: bio.twitter ?? "",
  };

  return (
    <footer className="relative px-6 pb-10 pt-24">
      <div className="mx-auto max-w-6xl">
        {/* Oversized outlined name; the stroke lights up on hover */}
        <p
          aria-hidden
          className="select-none whitespace-nowrap font-semibold leading-[0.8] tracking-[-0.055em] text-[clamp(3rem,13.5vw,12.25rem)] text-transparent [-webkit-text-stroke:1px_color-mix(in_oklch,var(--foreground)_14%,transparent)] transition-[-webkit-text-stroke-color] duration-700 hover:[-webkit-text-stroke-color:var(--primary)]"
        >
          {bio.name}
        </p>

        <div className="mt-6 flex flex-col gap-6 border-t hairline pt-6 md:flex-row md:items-center md:justify-between">
          <p className="label-mono">
            © {new Date().getFullYear()} {bio.name}
            {bio.location && <> · {bio.location}</>}
          </p>

          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            {NAV.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="label-mono hover:text-primary transition-colors"
              >
                {link.label}
              </Link>
            ))}
            {Object.entries(socials)
              .filter(([, url]) => url)
              .map(([platform, url]) => (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="label-mono hover:text-primary transition-colors"
                >
                  {platform} ↗
                </a>
              ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
