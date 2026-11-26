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
      src={
        mark
          ? "/brand/guild-manager-mark.png?v=2"
          : "/brand/guild-manager.png?v=2"
      }
      alt="Guild Manager"
      width={mark ? 347 : 1787}
      height={444}
      className={`guild-logo ${mark ? "guild-logo-mark" : ""} ${className}`}
      priority={priority}
    />
  );
}
