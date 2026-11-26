import Image from "next/image";
import guildLogo from "../../../public/brand/guild-manager.png";
import guildMark from "../../../public/brand/guild-manager-mark.png";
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
      src={mark ? guildMark : guildLogo}
      alt="Guild Manager"
      className={`guild-logo ${mark ? "guild-logo-mark" : ""} ${className}`}
      priority={priority}
    />
  );
}
