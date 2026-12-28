import Link from "next/link";
import { Fragment, type ReactNode } from "react";

/* Turns [label](/path) and **bold** in our own data files into elements. */
export function Rich({ children }: { children: string }) {
  const out: ReactNode[] = children.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    const cls =
      "underline decoration-[var(--rule-strong)] underline-offset-4 transition-colors duration-300 hover:decoration-[var(--accent)] text-[var(--ink)]";
    if (link) {
      return link[2].startsWith("http") ? (
        <a key={i} href={link[2]} target="_blank" rel="noreferrer" className={cls}>
          {link[1]}
        </a>
      ) : (
        <Link key={i} href={link[2]} className={cls}>
          {link[1]}
        </Link>
      );
    }
    if (part.startsWith("**")) {
      return (
        <strong key={i} className="font-medium text-[var(--ink)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
  return <>{out}</>;
}
