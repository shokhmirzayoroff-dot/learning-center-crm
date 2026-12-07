import Link from "next/link";

// Logo mark (three theme colours) + app name.
export default function Brand({ href, name }) {
  const content = (
    <span className="flex items-center gap-2 font-semibold">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary via-secondary to-accent text-sm font-bold text-on-primary" aria-hidden="true">
        C
      </span>
      <span className="truncate">{name}</span>
    </span>
  );
  return href ? <Link href={href} className="min-w-0">{content}</Link> : content;
}
