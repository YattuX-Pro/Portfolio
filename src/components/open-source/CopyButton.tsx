"use client";

import { useEffect, useRef, useState } from "react";
import { HiCheck, HiOutlineClipboardDocument } from "react-icons/hi2";

/* Bouton Copier. Le texte est lu à l'appel (`getText`) plutôt que passé en
   prop : un bloc de code coloré par Shiki n'existe que dans le DOM. */
export default function CopyButton({
  getText,
  className = "",
}: {
  getText: () => string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getText());
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      /* Presse-papiers refusé (contexte non sécurisé) : rien à signaler,
         le texte reste sélectionnable à la main. */
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Copié" : "Copier"}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors duration-200 hover:text-ink cursor-pointer ${className}`}
    >
      {copied ? <HiCheck size={16} aria-hidden /> : <HiOutlineClipboardDocument size={16} aria-hidden />}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copié dans le presse-papiers" : ""}
      </span>
    </button>
  );
}
