import Link from "next/link";
import LogoMark from "./logo-mark";

// Logo mark + app name (header).
export default function Brand({ href, name }) {
  const content = (
    <span className="flex items-center gap-2 font-semibold">
      <LogoMark size="sm" />
      <span className="truncate">{name}</span>
    </span>
  );
  return href ? <Link href={href} className="min-w-0">{content}</Link> : content;
}
