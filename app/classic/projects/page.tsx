import { ClassicProjects } from "@/components/classic/projects";

export const runtime = "edge";

export default function Page() {
  return (
    <div className="pt-8">
      <ClassicProjects all />
    </div>
  );
}
