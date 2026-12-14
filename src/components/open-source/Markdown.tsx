import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { MarkdownAsync, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeShiki from "@shikijs/rehype";
import CodeBlock from "@/components/open-source/CodeBlock";
import Mermaid from "@/components/open-source/Mermaid";

/* Rendu Markdown de la documentation, côté serveur et au build : la
   coloration syntaxique (Shiki) ne part pas dans le JavaScript du client.
   Seuls deux îlots sont interactifs : le bouton Copier des blocs de code et
   les diagrammes Mermaid, dessinés dans le navigateur. */

type Resolve = (href: string) => { href: string; external: boolean };

/* Les blocs ```mermaid ne passent pas par Shiki : ils deviennent un élément
   <mermaid-diagram chart="…">, que le composant `Mermaid` dessine. Parcours à
   la main plutôt qu'avec unist-util-visit, pour ne pas ajouter de dépendance
   pour dix lignes. */
type MdNode = {
  type: string;
  lang?: string | null;
  value?: string;
  children?: MdNode[];
  data?: Record<string, unknown>;
};

function remarkMermaid() {
  return (tree: MdNode) => {
    const walk = (node: MdNode) => {
      node.children?.forEach((child, i) => {
        if (child.type === "code" && child.lang === "mermaid") {
          node.children![i] = {
            type: "mermaidDiagram",
            data: { hName: "mermaid-diagram", hProperties: { chart: child.value ?? "" } },
          };
        } else {
          walk(child);
        }
      });
    };
    walk(tree);
  };
}

function Heading({
  as: Tag,
  id,
  children,
}: {
  as: "h2" | "h3" | "h4";
  id?: string;
  children?: ReactNode;
}) {
  return (
    <Tag id={id} className="group scroll-mt-24">
      {children}
      {id ? (
        <a
          href={`#${id}`}
          aria-label="Lien vers cette section"
          className="ml-2 text-ink-muted no-underline opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100"
        >
          #
        </a>
      ) : null}
    </Tag>
  );
}

export default async function Markdown({
  markdown,
  resolveLink,
}: {
  markdown: string;
  resolveLink: Resolve;
}) {
  const components: Components & {
    "mermaid-diagram": (props: { chart?: string }) => ReactNode;
  } = {
    a: ({ href = "", children, node: _node, ...rest }) => {
      void _node;
      const { href: target, external } = resolveLink(href);
      if (external) {
        return (
          <a href={target} target="_blank" rel="noopener noreferrer" {...rest}>
            {children}
          </a>
        );
      }
      if (target.startsWith("#")) return <a href={target}>{children}</a>;
      return <Link href={target}>{children}</Link>;
    },
    h2: ({ id, children }) => <Heading as="h2" id={id}>{children}</Heading>,
    h3: ({ id, children }) => <Heading as="h3" id={id}>{children}</Heading>,
    h4: ({ id, children }) => <Heading as="h4" id={id}>{children}</Heading>,
    /* Un tableau large défile dans son cadre au lieu d'élargir la page. */
    table: ({ children, node: _node, ...rest }) => {
      void _node;
      return (
        <div className="doc-table" tabIndex={0} role="region" aria-label="Tableau">
          <table {...rest}>{children}</table>
        </div>
      );
    },
    pre: ({ children, node: _node, ...rest }) => {
      void _node;
      return <CodeBlock {...(rest as ComponentProps<"pre">)}>{children}</CodeBlock>;
    },
    /* Les images des README (badges) sont déjà retirées ; une image restante
       viendrait d'une URL externe, on la laisse au navigateur. */
    "mermaid-diagram": ({ chart }) => <Mermaid chart={chart ?? ""} />,
  };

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
        components={components as Components}
      >
        {markdown}
      </MarkdownAsync>
    </div>
  );
}
