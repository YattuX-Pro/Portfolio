"use client";

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { buildComponents, remarkMermaid } from "@/components/open-source/markdown-shared";
import type { LinkResolver } from "@/lib/open-source/docs";

/* Aperçu de l'admin : le même rendu que le site, sans la coloration Shiki
   (trop lourde pour le navigateur ; les blocs de code restent lisibles). */
export default function MarkdownPreview({
  markdown,
  resolveLink,
}: {
  markdown: string;
  resolveLink: LinkResolver;
}) {
  return (
    <div className="doc-prose">
      <Markdown
        remarkPlugins={[remarkGfm, remarkMermaid]}
        rehypePlugins={[rehypeSlug]}
        components={buildComponents(resolveLink)}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
