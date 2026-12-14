"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ClassicThemeToggle } from "@/components/classic/theme-toggle";

const navItems = [
  { href: "/classic", label: "About", index: "01" },
  { href: "/classic/experience", label: "Experience", index: "02" },
  { href: "/classic/projects", label: "Work", index: "03" },
  { href: "/classic/skills", label: "Toolkit", index: "04" },
  { href: "/classic/contact", label: "Contact", index: "05" },
];

interface ClassicNavProps {
  /** Owner's name, passed from the server (bio). */
  name?: string;
}

export function ClassicNav({ name = "Portfolio" }: ClassicNavProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className={`sticky top-0 z-40 transition-colors duration-300 ${
        scrolled || mobileMenuOpen
          ? "bg-background/75 backdrop-blur-xl border-b hairline"
          : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/classic" className="group flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="led" />
          <span>{name}</span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative rounded-md px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                  isActive ? "text-foreground" : "text-foreground/50 hover:text-foreground"
                }`}
              >
                <span className={isActive ? "text-primary" : "text-foreground/30"}>
                  {item.index}
                </span>{" "}
                {item.label}
                {isActive && (
                  <span className="led absolute -bottom-0.5 left-1/2 -translate-x-1/2" />
                )}
              </Link>
            );
          })}

          <span className="mx-3 h-5 w-px bg-foreground/10" />
          <Link
            href="/fantasy"
            className="mr-2 rounded-md border hairline px-3 py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-foreground/70 transition-colors hover:text-foreground"
            title="The same portfolio as a pixel RPG. It starts in the bright realm; the dark realm (graphic gore) only opens if you choose it."
          >
            ▶ Play it
          </Link>
          <ClassicThemeToggle />
        </div>

        {/* Mobile Menu Button & Theme */}
        <div className="flex items-center gap-2 md:hidden">
          <ClassicThemeToggle />
          <button
            type="button"
            className="rounded-md border hairline p-2"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {mobileMenuOpen && (
        <div className="absolute left-0 right-0 top-full border-b hairline bg-background/95 backdrop-blur-xl md:hidden animate-in fade-in slide-in-from-top-2">
          <div className="mx-auto flex max-w-6xl flex-col px-6 py-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between border-b hairline py-4 last:border-0 ${
                    isActive ? "text-primary" : "text-foreground/80"
                  }`}
                >
                  <span className="text-lg font-medium">{item.label}</span>
                  <span className="font-mono text-xs text-foreground/40">{item.index}</span>
                </Link>
              );
            })}
            <Link href="/fantasy" className="flex items-center justify-between py-4 text-foreground/80">
              <span className="text-lg font-medium">▶ Play it as a game</span>
              <span className="font-mono text-[10px] text-foreground/40">dark realm is opt-in</span>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
