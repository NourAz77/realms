"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ClassicThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="group flex items-center gap-2 rounded-md border hairline px-2.5 py-2 transition-colors hover:border-primary/60"
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title="Toggle theme (L)"
    >
      {!mounted ? (
        <span className="block h-4 w-4" />
      ) : isDark ? (
        <Sun className="h-4 w-4 text-foreground/70 transition-transform duration-500 group-hover:rotate-90 group-hover:text-primary" />
      ) : (
        <Moon className="h-4 w-4 text-foreground/70 transition-transform duration-500 group-hover:-rotate-12 group-hover:text-primary" />
      )}
      <kbd className="hidden font-mono text-[10px] text-foreground/40 lg:inline">L</kbd>
    </button>
  );
}
