"use client";

import { useEffect, useId, useState } from "react";
import { useTheme } from "next-themes";

/* Diagramme Mermaid, dessiné dans le navigateur.

   La bibliothèque est lourde : elle n'est chargée (import dynamique) que sur
   une page qui contient un diagramme, jamais sur l'accueil. Le diagramme est
   redessiné quand le thème change, pour suivre le clair et le sombre.
   En attendant — ou si le rendu échoue — la source reste affichée : c'est un
   texte lisible, pas un trou dans la page. */
export default function Mermaid({ chart }: { chart: string }) {
  const { resolvedTheme } = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        const dark = resolvedTheme === "dark";
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: dark ? "dark" : "neutral",
          fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif",
        });
        const { svg } = await mermaid.render(`mmd-${id}-${dark ? "d" : "l"}`, chart);
        if (!cancelled) setSvg(svg);
      } catch {
        if (!cancelled) setSvg(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [chart, id, resolvedTheme]);

  if (!svg) {
    return (
      <div className="doc-code">
        <pre>
          <code>{chart}</code>
        </pre>
      </div>
    );
  }

  return (
    <figure
      className="doc-mermaid"
      role="img"
      aria-label="Diagramme"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
