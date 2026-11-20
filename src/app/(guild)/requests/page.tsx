import { Suspense } from "react";
import GuildRequestsContainer from "@/Containers/GuildRequests";

export default function RequestsPage() {
  return (
    <Suspense fallback={<p role="status">Loading requests…</p>}>
      <GuildRequestsContainer />
    </Suspense>
  );
}
