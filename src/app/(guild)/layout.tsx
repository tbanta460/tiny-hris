import type { ReactNode } from "react";
import GuildShell from "@/Components/GuildShell";

export default function GuildLayout({ children }: { children: ReactNode }) {
  return <GuildShell>{children}</GuildShell>;
}
