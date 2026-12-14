import type React from "react";
import type { Metadata } from "next";
import { getBio, getSettings } from "@/lib/cms-loader";
import { ClassicNav } from "@/components/classic/nav";
import { ClassicFooter } from "@/components/classic/footer";
import { GridBackdrop } from "@/components/classic/grid-backdrop";

/** Page title/description come from Settings, falling back to the bio. */
export async function generateMetadata(): Promise<Metadata> {
  const [bio, settings] = await Promise.all([getBio(), getSettings()]);
  return {
    title: settings?.siteTitle || (bio ? `${bio.name} — ${bio.title}` : "Portfolio"),
    description: settings?.siteDescription || bio?.intro || undefined,
  };
}

export default async function ClassicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const bio = await getBio();

  return (
    <div className="relative isolate min-h-screen">
      <GridBackdrop />
      <ClassicNav name={bio?.name} />
      <main>{children}</main>
      <ClassicFooter />
    </div>
  );
}
