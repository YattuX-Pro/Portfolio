import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeShiki from "@shikijs/rehype";
import { buildComponents, remarkMermaid } from "@/components/open-source/markdown-shared";
import type { LinkResolver } from "@/lib/open-source/docs";

/* Rendu Markdown de la documentation, côté serveur : la coloration
   syntaxique (Shiki) ne part pas dans le JavaScript du client. Seuls deux
   îlots sont interactifs : le bouton Copier des blocs de code et les
   diagrammes Mermaid, dessinés dans le navigateur. */
export default async function Markdown({
  markdown,
  resolveLink,
}: {
  markdown: string;
  resolveLink: LinkResolver;
}) {
  return (
    <div className="doc-prose">
      <MarkdownAsync
        remarkPlugins={[remarkGfm, remarkMermaid]}
        rehypePlugins={[
          rehypeSlug,
          [
            rehypeShiki,
            {
              themes: { light: "github-light", dark: "github-dark" },
              defaultColor: false,
              defaultLanguage: "text",
              fallbackLanguage: "text",
              addLanguageClass: true,
            },
          ],
        ]}
        components={buildComponents(resolveLink)}
      >
        {markdown}
      </MarkdownAsync>
    </div>
  );
}
