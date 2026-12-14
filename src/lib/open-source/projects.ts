import type { OssDocPage, OssProject } from "@/lib/db/schema";

/* ── Projets open source : modèle de lecture ──────────────────────────────
   Les projets et leurs pages de documentation vivent en base (tables
   `oss_projects` et `oss_doc_pages`, admin « Open Source »). Ce module ne
   fait que les mettre en forme pour les pages : URL d'une page, sections de
   la navigation, page voisine.

   Le slug d'une page est un chemin (« yatt-vsa/architecture ») ; vide, c'est
   l'accueil de la doc. */

export type DocProject = OssProject & { pages: OssDocPage[] };

export type DocSection = { title: string; pages: OssDocPage[] };

export function slugSegments(page: Pick<OssDocPage, "slug">): string[] {
  return page.slug.split("/").filter(Boolean);
}

export function pageHref(project: Pick<OssProject, "slug">, slug: string | string[]): string {
  const segments = Array.isArray(slug) ? slug : slug.split("/").filter(Boolean);
  return ["/open-source", project.slug, ...segments].join("/");
}

export function findPage(project: DocProject, slug: string[]): OssDocPage | undefined {
  const key = slug.join("/");
  return project.pages.find((p) => p.slug === key);
}

/* Les sections dans l'ordre de leur première page ; les pages d'une section
   gardent leur ordre, même si une page d'une autre section s'intercale. */
export function sectionsOf(project: DocProject): DocSection[] {
  const sections: DocSection[] = [];
  for (const page of project.pages) {
    const existing = sections.find((s) => s.title === page.section);
    if (existing) existing.pages.push(page);
    else sections.push({ title: page.section, pages: [page] });
  }
  return sections;
}

/* L'ordre de lecture : celui de la navigation, section par section. */
export function readingOrder(project: DocProject): OssDocPage[] {
  return sectionsOf(project).flatMap((s) => s.pages);
}

export function pageTitle(page: OssDocPage): string {
  return page.title?.trim() || page.label;
}

/** « v1.0.0 · Licence MIT », sans les morceaux absents. */
export function metaLine(project: Pick<OssProject, "version" | "license">): string {
  return [project.version && `v${project.version}`, project.license && `Licence ${project.license}`]
    .filter(Boolean)
    .join(" · ");
}
