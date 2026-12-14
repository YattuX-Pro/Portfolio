import { cache } from "react";
import { and, asc, count, eq } from "drizzle-orm";
import { db } from "./index";
import { isStorageKey, publicObjectUrl } from "@/lib/storage";
import {
  projects,
  skillCategories,
  skillItems,
  siteSettings,
  experiences,
  ossProjects,
  ossDocPages,
} from "./schema";

/* `cache()` déduplique par requête : si plusieurs composants serveur
   demandent les mêmes données pendant un même rendu, une seule requête part. */

/* Volontairement NON résolu : c'est la requête de l'ADMINISTRATION, dont le
   formulaire réécrit cvUrl tel quel. Résoudre ici ferait enregistrer l'URL
   complète à la place de la clé au premier réenregistrement, figeant
   l'endpoint de la branche dans la base. Même piège que getAllProjects. */
export const getSettings = cache(async () => {
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
  return row ?? null;
});

/* Version pour les pages PUBLIQUES : la clé de stockage du CV devient une
   URL téléchargeable. */
export const getPublicSettings = cache(async () => {
  const row = await getSettings();
  if (!row || !isStorageKey(row.cvUrl)) return row;
  return { ...row, cvUrl: publicObjectUrl(row.cvUrl) };
});

/* Le journal de bord, du plus récent au plus ancien. */
export const getExperiences = cache(async () =>
  db.select().from(experiences).orderBy(asc(experiences.position)),
);

/* Une clé de stockage devient une URL publique au moment du rendu.
   La base ne garde que la clé : l'endpoint dépend de la branche Neon et le
   figer en colonne casserait les images au premier changement de branche. */
function resolveImages<T extends { imageUrl: string | null; imageMobileUrl: string | null }>(rows: T[]): T[] {
  const resolve = (v: string | null) => (isStorageKey(v) ? publicObjectUrl(v) : v);
  return rows.map((row) => ({
    ...row,
    imageUrl: resolve(row.imageUrl),
    imageMobileUrl: resolve(row.imageMobileUrl),
  }));
}

export const getPublishedProjects = cache(async () =>
  resolveImages(
    await db
      .select()
      .from(projects)
      .where(eq(projects.published, true))
      .orderBy(asc(projects.position)),
  ),
);

/* Volontairement NON résolu : c'est la requête de l'administration, dont le
   formulaire réécrit imageUrl tel quel. Résoudre ici ferait enregistrer
   l'URL complète à la place de la clé au premier réenregistrement, figeant
   l'endpoint de la branche dans la base. */
export const getAllProjects = cache(async () =>
  db.select().from(projects).orderBy(asc(projects.position)),
);

/* Catégories + entrées en deux requêtes puis regroupement en mémoire,
   plutôt qu'une requête par catégorie (N+1). */
export const getSkills = cache(async () => {
  const [cats, items] = await Promise.all([
    db.select().from(skillCategories).orderBy(asc(skillCategories.position)),
    db.select().from(skillItems).orderBy(asc(skillItems.position)),
  ]);

  const byCategory = new Map<number, typeof items>();
  for (const item of items) {
    const bucket = byCategory.get(item.categoryId);
    if (bucket) bucket.push(item);
    else byCategory.set(item.categoryId, [item]);
  }

  return cats.map((cat) => ({ ...cat, items: byCategory.get(cat.id) ?? [] }));
});

/* Tout ce dont la page publique a besoin, en parallèle. */
export const getSiteData = cache(async () => {
  const [settings, projectList, skills, journey] = await Promise.all([
    getPublicSettings(),
    getPublishedProjects(),
    getSkills(),
    getExperiences(),
  ]);
  return { settings, projects: projectList, skills, journey };
});

export type SiteData = Awaited<ReturnType<typeof getSiteData>>;
export type SkillGroup = SiteData["skills"][number];

/* ─── Open Source ─────────────────────────────────────────────────────── */

/* La liste publique : projets publiés, avec le nombre de pages publiées. */
/* Tant que la migration 0008 n'a pas tourné sur une base (déploiement de
   prévisualisation, prod avant migration), les tables open source n'existent
   pas : la doc publique se comporte alors comme vide au lieu de faire échouer
   le build. Toute autre erreur remonte. */
async function ossOr<T>(fallback: T, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (e) {
    const err = e as { code?: string; cause?: { code?: string } };
    if (err.code === "42P01" || err.cause?.code === "42P01") return fallback;
    throw e;
  }
}

export const getPublishedOssProjects = cache(async () => {
  const [rows, counts] = await ossOr([[], []] as const, async () => Promise.all([
    db
      .select()
      .from(ossProjects)
      .where(eq(ossProjects.published, true))
      .orderBy(asc(ossProjects.position)),
    db
      .select({ projectId: ossDocPages.projectId, n: count() })
      .from(ossDocPages)
      .where(eq(ossDocPages.published, true))
      .groupBy(ossDocPages.projectId),
  ]));
  const byId = new Map(counts.map((c) => [c.projectId, Number(c.n)]));
  return rows.map((p) => ({ ...p, pageCount: byId.get(p.id) ?? 0 }));
});

/* Un projet publié et ses pages publiées, dans l'ordre. `null` si absent. */
export const getPublishedOssProject = cache(async (slug: string) => ossOr(null, async () => {
  const [project] = await db
    .select()
    .from(ossProjects)
    .where(and(eq(ossProjects.slug, slug), eq(ossProjects.published, true)))
    .limit(1);
  if (!project) return null;
  const pages = await db
    .select()
    .from(ossDocPages)
    .where(and(eq(ossDocPages.projectId, project.id), eq(ossDocPages.published, true)))
    .orderBy(asc(ossDocPages.position), asc(ossDocPages.id));
  return { ...project, pages };
}));

/* Toutes les routes de doc publiées, pour la génération statique. */
export const getPublishedOssRoutes = cache(async () => ossOr([], () =>
  db
    .select({ project: ossProjects.slug, page: ossDocPages.slug })
    .from(ossDocPages)
    .innerJoin(ossProjects, eq(ossDocPages.projectId, ossProjects.id))
    .where(and(eq(ossProjects.published, true), eq(ossDocPages.published, true))),
));

/* Administration : tous les projets, brouillons compris, avec leur nombre
   de pages. */
export const getAllOssProjects = cache(async () => {
  const [rows, counts] = await Promise.all([
    db.select().from(ossProjects).orderBy(asc(ossProjects.position)),
    db
      .select({ projectId: ossDocPages.projectId, n: count() })
      .from(ossDocPages)
      .groupBy(ossDocPages.projectId),
  ]);
  const byId = new Map(counts.map((c) => [c.projectId, Number(c.n)]));
  return rows.map((p) => ({ ...p, pageCount: byId.get(p.id) ?? 0 }));
});

/* Administration : un projet et toutes ses pages. */
export const getOssProjectForAdmin = cache(async (id: number) => {
  const [project] = await db.select().from(ossProjects).where(eq(ossProjects.id, id)).limit(1);
  if (!project) return null;
  const pages = await db
    .select()
    .from(ossDocPages)
    .where(eq(ossDocPages.projectId, id))
    .orderBy(asc(ossDocPages.position), asc(ossDocPages.id));
  return { ...project, pages };
});

export type OssProjectWithPages = NonNullable<Awaited<ReturnType<typeof getPublishedOssProject>>>;
export type OssProjectListItem = Awaited<ReturnType<typeof getAllOssProjects>>[number];
