"use client";

import { useEffect, useState } from "react";
import type { TocEntry } from "@/lib/open-source/docs";

/* Sommaire de la page, colonne de droite (à partir de 1280 px).
   Le titre actif suit la lecture : le dernier titre passé sous la barre de
   navigation. Lecture des positions au scroll, sans state à chaque pixel :
   le state ne change que quand le titre actif change. */
export default function DocToc({ toc }: { toc: TocEntry[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (toc.length === 0) return;
    const onScroll = () => {
      const line = 120;
      let current: string | null = null;
      for (const entry of toc) {
        const el = document.getElementById(entry.id);
        if (el && el.getBoundingClientRect().top <= line) current = entry.id;
      }
      setActive((prev) => (prev === current ? prev : current));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [toc]);

  if (toc.length === 0) return null;

  return (
    <nav aria-label="Sur cette page">
      <p className="meta mb-3">Sur cette page</p>
      <ul className="space-y-1.5">
        {toc.map((entry) => (
          <li key={entry.id} className={entry.depth === 3 ? "pl-3" : ""}>
            <a
              href={`#${entry.id}`}
              className={`block text-[13px] leading-snug transition-colors duration-200 ${
                active === entry.id ? "text-brand" : "text-ink-muted hover:text-ink"
              }`}
            >
              {entry.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
