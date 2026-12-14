import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import GithubSlugger from "github-slugger";
import { allPages, pageHref, type DocPage, type OpenSourceProject } from "./projects";

/* Lecture d'une page de documentation, au build (les routes sont statiques).

   Le Markdown vient tel quel du dépôt du projet. On n'en retire que ce qui
   fait double emploi avec la mise en page du site :
     - le titre H1, rendu par la page elle-même ;
     - la ligne « **Français** | [English](…) » ;
     - les badges (CI, licence…), remplacés par l'en-tête du projet. */

export type TocEntry = { id: string; text: string; depth: 2 | 3 };

export type LoadedDoc = {
  title: string;
  markdown: string;
  toc: TocEntry[];
};

const CONTENT_ROOT = path.join(process.cwd(), "content", "open-source");

export async function loadDoc(project: OpenSourceProject, page: DocPage): Promise<LoadedDoc> {
  const raw = await readFile(path.join(CONTENT_ROOT, project.slug, page.file), "utf8");
  const lines = raw.replace(/\r\n/g, "\n").split("\n");

  let title = page.label;
  const kept: string[] = [];
  let inFence = false;
  let titleTaken = false;

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (!inFence) {
      if (!titleTaken && /^#\s+/.test(line)) {
        title = stripInline(line.replace(/^#\s+/, ""));
        titleTaken = true;
        continue;
      }
      if (/^\*\*Français\*\*\s*\|/.test(line)) continue;
      if (/^\[!\[/.test(line)) continue;
    }
    kept.push(line);
  }

  const markdown = kept.join("\n").replace(/^\s+/, "");
  return { title, markdown, toc: extractToc(markdown) };
}

/* Même algorithme que rehype-slug (github-slugger), appliqué aux titres dans
   le même ordre : les ancres du sommaire correspondent donc à celles du HTML,
   doublons compris. Tous les niveaux passent par le slugger, même ceux qui ne
   vont pas au sommaire, sinon le compteur des doublons se décalerait. */
function extractToc(markdown: string): TocEntry[] {
  const slugger = new GithubSlugger();
  const toc: TocEntry[] = [];
  let inFence = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const text = stripInline(m[2]);
    const id = slugger.slug(text);
    const depth = m[1].length;
    if (depth === 2 || depth === 3) toc.push({ id, text, depth });
  }
  return toc;
}

/** Texte brut d'un titre Markdown : sans `code`, **gras** ni [liens](…). */
function stripInline(s: string): string {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_]/g, "")
    .trim();
}

/* ── Résolution des liens ────────────────────────────────────────────────
   Un lien relatif est résolu par rapport au fichier qui le contient, comme
   GitHub le ferait. Si le fichier visé a une page ici (ou un alias), le lien
   devient interne ; sinon il pointe vers le fichier sur GitHub. Les liens
   absolus vers le dépôt lui-même suivent la même règle. */
export function createLinkResolver(project: OpenSourceProject, page: DocPage) {
  const byFile = new Map<string, string>();
  for (const p of allPages(project)) byFile.set(p.file, pageHref(project, p.slug));
  for (const [file, slug] of Object.entries(project.aliases ?? {})) {
    byFile.set(file, pageHref(project, slug));
  }

  const repoBlob = `${project.repoUrl}/blob/${project.repoBranch}/`;
  const repoTree = `${project.repoUrl}/tree/${project.repoBranch}/`;

  return function resolve(href: string): { href: string; external: boolean } {
    if (href.startsWith("#")) return { href, external: false };

    let repoPath: string | null = null;
    let hash = "";

    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) {
      const prefix = [repoBlob, repoTree].find((p) => href.startsWith(p));
      if (!prefix) return { href, external: true };
      [repoPath, hash = ""] = href.slice(prefix.length).split("#");
    } else {
      const [rel, h = ""] = href.split("#");
      hash = h;
      repoPath = path.posix.normalize(path.posix.join(path.posix.dirname(page.file), rel));
    }

    repoPath = repoPath.replace(/^\/+/, "").replace(/\/$/, "");
    const internal = byFile.get(repoPath);
    const suffix = hash ? `#${hash}` : "";
    if (internal) return { href: internal + suffix, external: false };
    return { href: repoBlob + repoPath + suffix, external: true };
  };
}

export function sourceUrl(project: OpenSourceProject, page: DocPage): string {
  return `${project.repoUrl}/blob/${project.repoBranch}/${page.file}`;
}
