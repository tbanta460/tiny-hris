import Image from "next/image";
import "./brand.css";

export default function GuildLogo({
  mark = false,
  className = "",
  priority = false,
}: {
  mark?: boolean;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={mark ? "/brand/guild-manager-mark.png" : "/brand/guild-manager.png"}
      alt="Guild Manager"
      width={mark ? 364 : 1626}
      height={mark ? 466 : 491}
      className={`guild-logo ${mark ? "guild-logo-mark" : ""} ${className}`}
      priority={priority}
    />
  );
}
