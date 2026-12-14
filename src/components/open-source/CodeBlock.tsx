"use client";

import { useRef, type ComponentProps } from "react";
import CopyButton from "@/components/open-source/CopyButton";

/* Bloc de code de la doc : le <pre> produit par Shiki, plus un bouton Copier.
   Le bouton est dans un cadre posé en `absolute` hors du <pre>, pour ne pas
   défiler avec le code quand une ligne longue fait apparaître l'ascenseur. */
export default function CodeBlock({ children, ...rest }: ComponentProps<"pre">) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <div className="doc-code group relative">
      <pre ref={ref} {...rest}>
        {children}
      </pre>
      <CopyButton
        getText={() => ref.current?.innerText.replace(/\n$/, "") ?? ""}
        className="absolute right-2 top-2 bg-bg/80 opacity-0 backdrop-blur-sm group-hover:opacity-100 focus-visible:opacity-100"
      />
    </div>
  );
}
