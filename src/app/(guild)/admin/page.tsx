import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getDatabase } from "@/server/db";
import { findAccount, sessionCookie } from "@/server/auth";
import { guildDebugEnabled } from "@/server/guild/debug";
import GuildAdminContainer from "@/Containers/GuildAdmin";
export default async function AdminPage() {
  const account = await findAccount(
    await getDatabase(),
    (await cookies()).get(sessionCookie)?.value,
  );
  if (account?.role !== "admin" || !guildDebugEnabled()) notFound();
  return <GuildAdminContainer />;
}
