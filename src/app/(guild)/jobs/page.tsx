import { Suspense } from "react";
import GuildSkills from "@/Containers/GuildSkills";
export default function JobsPage() {
  return (
    <Suspense fallback={<p>Opening skill records…</p>}>
      <GuildSkills />
    </Suspense>
  );
}
