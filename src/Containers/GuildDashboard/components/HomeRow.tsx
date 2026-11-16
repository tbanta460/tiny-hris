import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

export default function HomeRow({
  href,
  icon: Icon,
  title,
  detail,
  meta,
  urgent = false,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  detail?: string;
  meta?: string;
  urgent?: boolean;
}) {
  return (
    <Link href={href} className={`home-row${urgent ? " is-urgent" : ""}`}>
      <span className="home-row-icon">
        <Icon size={21} strokeWidth={1.6} />
      </span>
      <span className="home-row-copy">
        <strong>{title}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
      {meta ? <span className="home-row-meta">{meta}</span> : null}
      <ChevronRight size={17} className="home-row-arrow" aria-hidden="true" />
    </Link>
  );
}
