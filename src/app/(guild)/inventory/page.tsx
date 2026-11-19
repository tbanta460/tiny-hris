import GuildInventoryContainer from "@/Containers/GuildInventory";
import { Suspense } from "react";
export default function InventoryPage() {
  return (
    <Suspense fallback={null}>
      <GuildInventoryContainer />
    </Suspense>
  );
}
