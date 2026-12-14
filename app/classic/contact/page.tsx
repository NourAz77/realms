import { ClassicContact } from "@/components/classic/contact";

export const runtime = "edge";

export default function Page() {
  return (
    <div className="pt-8">
      <ClassicContact />
    </div>
  );
}
