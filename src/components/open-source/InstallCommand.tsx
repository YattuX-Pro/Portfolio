"use client";

import CopyButton from "@/components/open-source/CopyButton";

/* La commande d'installation d'un projet, en mono, avec un bouton Copier. */
export default function InstallCommand({
  command,
  className = "",
}: {
  command: string;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-lg border border-line bg-bg py-1.5 pl-4 pr-1.5 ${className}`}
    >
      <span aria-hidden className="select-none font-mono text-[14px] text-brand">
        $
      </span>
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[14px] text-ink">
        {command}
      </code>
      <CopyButton getText={() => command} />
    </div>
  );
}
