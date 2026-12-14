import { redirect } from "next/navigation";

export default function Home() {
  // The Chronicle (the playable portfolio) is the front door; the classic site is one click away from it.
  redirect("/fantasy");
}
