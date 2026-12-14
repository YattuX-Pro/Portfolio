import GithubSlugger from "github-slugger";
import type { OssDocPage } from "@/lib/db/schema";
import { pageHref, type DocProject } from "./projects";

/* Outils de rendu d'une page de documentation : sommaire et liens.
   Sans accès à la base ni au disque, ce module sert aussi à l'aperçu de
   l'admin. */

export type TocEntry = { id: string; text: string; depth: 2 | 3 };

/* Même algorithme que rehype-slug (github-slugger), appliqué aux titres dans
   le même ordre : les ancres du sommaire correspondent donc à celles du HTML,
   doublons compris. Tous les niveaux passent par le slugger, même ceux qui ne
   vont pas au sommaire, sinon le compteur des doublons se décalerait. */
export function extractToc(markdown: string): TocEntry[] {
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
export function stripInline(s: string): string {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_]/g, "")
    .trim();
}

/* ── Résolution des liens ────────────────────────────────────────────────
   Un lien relatif est résolu par rapport au fichier source de la page
   (`sourcePath`), comme GitHub le ferait. Si le fichier visé est la source
   d'une autre page, le lien devient interne ; sinon il pointe vers le
   fichier sur GitHub. Les liens absolus vers le dépôt suivent la même règle.

   Un index de dossier `…/docs/README.md` sans page à lui renvoie vers la
   page dont la source est le README du dossier parent (l'aperçu d'un
   template, par exemple). */
export type LinkResolver = (href: string) => { href: string; external: boolean };

export function createLinkResolver(project: DocProject, page: Pick<OssDocPage, "sourcePath">): LinkResolver {
  const byFile = new Map<string, string>();
  for (const p of project.pages) {
    if (p.sourcePath) byFile.set(p.sourcePath, pageHref(project, p.slug));
  }

  const repo = project.repoUrl?.replace(/\/+$/, "") ?? null;
  const repoBlob = repo ? `${repo}/blob/${project.repoBranch}/` : null;
  const repoTree = repo ? `${repo}/tree/${project.repoBranch}/` : null;
  const from = page.sourcePath ?? "";

  const internalFor = (repoPath: string) => {
    const direct = byFile.get(repoPath);
    if (direct) return direct;
    const m = repoPath.match(/^(.*)\/docs\/README\.md$/i);
    return m ? byFile.get(`${m[1]}/README.md`) : undefined;
  };

  return function resolve(href: string) {
    if (href.startsWith("#")) return { href, external: false };

    let repoPath: string;
    let hash = "";

    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//")) {
      const prefix = [repoBlob, repoTree].find((p) => p && href.startsWith(p));
      if (!prefix) return { href, external: true };
      [repoPath, hash = ""] = href.slice(prefix.length).split("#");
    } else if (href.startsWith("/")) {
      /* Lien absolu vers le site lui-même (écrit à la main dans l'admin). */
      return { href, external: false };
    } else {
      const [rel, h = ""] = href.split("#");
      hash = h;
      repoPath = joinPosix(dirname(from), rel);
    }

    repoPath = repoPath.replace(/^\/+/, "").replace(/\/$/, "");
    const suffix = hash ? `#${hash}` : "";
    const internal = internalFor(repoPath);
    if (internal) return { href: internal + suffix, external: false };
    if (!repoBlob) return { href, external: true };
    return { href: repoBlob + repoPath + suffix, external: true };
  };
}

export function sourceUrl(project: DocProject, page: OssDocPage): string | null {
  if (!project.repoUrl || !page.sourcePath) return null;
  return `${project.repoUrl.replace(/\/+$/, "")}/blob/${project.repoBranch}/${page.sourcePath}`;
}

/* `path.posix` à la main : ce module est aussi chargé côté client (aperçu
   de l'admin), où `node:path` n'existe pas. */
function dirname(p: string): string {
  const i = p.lastIndexOf("/");
  return i === -1 ? "" : p.slice(0, i);
}

function joinPosix(dir: string, rel: string): string {
  const out: string[] = [];
  for (const part of `${dir}/${rel}`.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}
