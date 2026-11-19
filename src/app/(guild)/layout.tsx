import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/server/db";
import { findAccount, sessionCookie } from "@/server/auth";
import GuildShell from "@/Components/GuildShell";
import GuildDataProvider from "@/Stores/provider/GuildDataProvider";
export const dynamic = "force-dynamic";
export default async function GuildLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await findAccount(
    await getDatabase(),
    (await cookies()).get(sessionCookie)?.value,
  );
  if (!account) redirect("/login");
  return (
    <GuildDataProvider account={account}>
      <GuildShell>{children}</GuildShell>
    </GuildDataProvider>
  );
}
