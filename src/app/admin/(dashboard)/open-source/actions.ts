"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ossDocPages, ossProjects } from "@/lib/db/schema";
import { assertAdmin } from "@/lib/admin-guard";

/* CHAQUE action commence par assertAdmin() : une server action est un point
   d'entrée HTTP à part entière, la vérification du layout ne la protège pas.
   Même structure que les actions du Parcours. */

export type ActionState = { error: string | null; ok?: boolean };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function refresh() {
  /* "layout" : la liste ET toutes les pages de doc en dessous. */
  revalidatePath("/open-source", "layout");
  revalidatePath("/admin/open-source", "layout");
}

/** Vide -> null, pour ne pas stocker de chaînes vides en base. */
function orNull(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "").trim();
  return s.length > 0 ? s : null;
}

/** Erreur d'unicité PostgreSQL (23505), directe ou enveloppée par Drizzle. */
function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

/* ─── Projets ─────────────────────────────────────────────────────────── */

function readProject(formData: FormData) {
  return {
    slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    name: String(formData.get("name") ?? "").trim(),
    tagline: String(formData.get("tagline") ?? "").trim(),
    summary: orNull(formData.get("summary")),
    install: orNull(formData.get("install")),
    version: orNull(formData.get("version")),
    license: orNull(formData.get("license")),
    /* Une étiquette par virgule, dans l'ordre saisi. */
    tags: String(formData.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    repoUrl: orNull(formData.get("repoUrl")),
    repoBranch: orNull(formData.get("repoBranch")) ?? "main",
    packageUrl: orNull(formData.get("packageUrl")),
    packageLabel: orNull(formData.get("packageLabel")),
    published: formData.get("published") === "on",
  };
}

function validateProject(v: ReturnType<typeof readProject>): string | null {
  if (!v.name) return "Le nom est obligatoire.";
  if (!v.slug) return "L'adresse (slug) est obligatoire.";
  if (!SLUG.test(v.slug)) {
    return "L'adresse ne prend que des minuscules, des chiffres et des tirets (ex. yatt-templates).";
  }
  if (!v.tagline) return "La phrase de présentation est obligatoire.";
  for (const url of [v.repoUrl, v.packageUrl]) {
    if (url && !/^https?:\/\//.test(url)) return "Les liens doivent commencer par https://.";
  }
  return null;
}

export async function createOssProject(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const values = readProject(formData);
  const invalid = validateProject(values);
  if (invalid) return { error: invalid };

  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(max(${ossProjects.position}), -1) + 1` })
    .from(ossProjects);

  try {
    await db.insert(ossProjects).values({ ...values, position: Number(next) });
  } catch (err) {
    if (isUniqueViolation(err)) return { error: "Un projet utilise déjà cette adresse." };
    throw err;
  }
  refresh();
  return { error: null, ok: true };
}

export async function updateOssProject(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return { error: "Projet introuvable." };

  const values = readProject(formData);
  const invalid = validateProject(values);
  if (invalid) return { error: invalid };

  try {
    await db
      .update(ossProjects)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(ossProjects.id, id));
  } catch (err) {
    if (isUniqueViolation(err)) return { error: "Un projet utilise déjà cette adresse." };
    throw err;
  }
  refresh();
  return { error: null, ok: true };
}

/* Supprime le projet ET ses pages (cascade de la clé étrangère). */
export async function deleteOssProject(formData: FormData) {
  await assertAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  await db.delete(ossProjects).where(eq(ossProjects.id, id));
  refresh();
}

/** Déplace un projet d'un cran, comme une étape du Parcours. */
export async function moveOssProject(formData: FormData) {
  await assertAdmin();

  const id = Number(formData.get("id"));
  const direction = String(formData.get("direction"));
  if (!Number.isInteger(id) || !["up", "down"].includes(direction)) return;

  const ordered = await db
    .select({ id: ossProjects.id })
    .from(ossProjects)
    .orderBy(ossProjects.position, ossProjects.id);

  await swapAndRewrite(ordered, id, direction, (rowId, position) =>
    db.update(ossProjects).set({ position }).where(eq(ossProjects.id, rowId)),
  );
  refresh();
}

/* ─── Pages de documentation ──────────────────────────────────────────── */

function readPage(formData: FormData) {
  return {
    section: String(formData.get("section") ?? "").trim(),
    /* « /yatt-vsa/architecture/ » → « yatt-vsa/architecture ». */
    slug: String(formData.get("slug") ?? "")
      .trim()
      .toLowerCase()
      .replace(/^\/+|\/+$/g, ""),
    label: String(formData.get("label") ?? "").trim(),
    title: orNull(formData.get("title")),
    content: String(formData.get("content") ?? "").replace(/\r\n/g, "\n"),
    sourcePath: orNull(formData.get("sourcePath")),
    published: formData.get("published") === "on",
  };
}

function validatePage(v: ReturnType<typeof readPage>): string | null {
  if (!v.section) return "La section est obligatoire.";
  if (!v.label) return "Le libellé est obligatoire.";
  if (v.slug && !v.slug.split("/").every((s) => SLUG.test(s))) {
    return "L'adresse ne prend que des minuscules, des chiffres, des tirets et des « / » (ex. yatt-vsa/architecture).";
  }
  return null;
}

export async function createDocPage(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const projectId = Number(formData.get("projectId"));
  if (!Number.isInteger(projectId)) return { error: "Projet introuvable." };

  const values = readPage(formData);
  const invalid = validatePage(values);
  if (invalid) return { error: invalid };

  /* Une nouvelle page va à la fin de la doc ; on la déplace ensuite. */
  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(max(${ossDocPages.position}), -1) + 1` })
    .from(ossDocPages)
    .where(eq(ossDocPages.projectId, projectId));

  try {
    await db.insert(ossDocPages).values({ ...values, projectId, position: Number(next) });
  } catch (err) {
    if (isUniqueViolation(err)) return { error: "Une page de ce projet utilise déjà cette adresse." };
    throw err;
  }
  refresh();
  return { error: null, ok: true };
}

export async function updateDocPage(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return { error: "Page introuvable." };

  const values = readPage(formData);
  const invalid = validatePage(values);
  if (invalid) return { error: invalid };

  try {
    await db
      .update(ossDocPages)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(ossDocPages.id, id));
  } catch (err) {
    if (isUniqueViolation(err)) return { error: "Une page de ce projet utilise déjà cette adresse." };
    throw err;
  }
  refresh();
  return { error: null, ok: true };
}

export async function deleteDocPage(formData: FormData) {
  await assertAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  await db.delete(ossDocPages).where(eq(ossDocPages.id, id));
  refresh();
}

/** Déplace une page d'un cran dans l'ordre de sa doc. */
export async function moveDocPage(formData: FormData) {
  await assertAdmin();

  const id = Number(formData.get("id"));
  const direction = String(formData.get("direction"));
  if (!Number.isInteger(id) || !["up", "down"].includes(direction)) return;

  const [page] = await db
    .select({ projectId: ossDocPages.projectId })
    .from(ossDocPages)
    .where(eq(ossDocPages.id, id))
    .limit(1);
  if (!page) return;

  const ordered = await db
    .select({ id: ossDocPages.id })
    .from(ossDocPages)
    .where(and(eq(ossDocPages.projectId, page.projectId)))
    .orderBy(ossDocPages.position, ossDocPages.id);

  await swapAndRewrite(ordered, id, direction, (rowId, position) =>
    db.update(ossDocPages).set({ position }).where(eq(ossDocPages.id, rowId)),
  );
  refresh();
}

/* Échange une ligne avec sa voisine puis réécrit tout l'ordre (0, 1, 2…),
   ce qui referme au passage les trous laissés par les suppressions. */
async function swapAndRewrite(
  ordered: { id: number }[],
  id: number,
  direction: string,
  write: (id: number, position: number) => Promise<unknown>,
) {
  const index = ordered.findIndex((row) => row.id === id);
  if (index === -1) return;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= ordered.length) return;

  const reordered = [...ordered];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
  await Promise.all(reordered.map((row, i) => write(row.id, i)));
}
