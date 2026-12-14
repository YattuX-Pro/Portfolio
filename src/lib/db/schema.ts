import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ─── Projets ───────────────────────────────────────────────────────────
   `position` pilote l'ordre d'affichage ; `published` permet de préparer
   un projet sans le publier. */
export const projects = pgTable(
  "projects",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    imageUrl: text("image_url"),
    /* Placeholder flou (LQIP) de l'image, en data URL base64 — une vignette
       d'une vingtaine de pixels, que next/image affiche étirée et floutée le
       temps du chargement.

       Stocké plutôt que recalculé au rendu : produire la vignette suppose de
       décoder l'image, ce qui n'a rien à faire dans le chemin de rendu d'une
       page. Nullable : les images d'avant cette colonne, et tout échec de
       génération, retombent sur un flou neutre côté composant. */
    imageBlur: text("image_blur"),
    /* ── Étude de cas ─────────────────────────────────────────────────
       Le détail affiché dans le panneau du site public. Tout est nullable :
       `description` reste le seul texte obligatoire, un projet peut donc
       exister sans étude de cas et le panneau n'affiche alors que les
       sections renseignées. */

    /* Le POURQUOI : le besoin, le problème de départ. */
    problem: text("problem"),
    /* La réponse apportée, côté produit comme côté technique. */
    solution: text("solution"),
    /* Ce que tu as fait dessus. « Développeur full-stack », « Analyste »… */
    role: text("role"),
    /* Texte et non entier : « 2025 », mais aussi « 2024 — 2025 ». Un projet
       s'étale rarement sur une année pile. */
    year: text("year"),

    /* ── Présentation sur le site ──────────────────────────────────────
       Le premier projet publié (position la plus basse) est le projet phare ;
       les suivants sont groupés par `kind` sous un intertitre. */

    /* `personal` (produit à moi), `employer` (réalisé pour un employeur,
       Netsen Group), `client` (réalisé pour un client, en freelance). Un nom
       et non un libellé : l'intertitre vit dans Projects.tsx. */
    kind: text("kind").notNull().default("personal"),
    /* La ligne de contexte au-dessus du titre : le client ou le cadre
       (« Ministère de l'Élevage », « Produit personnel »…). */
    context: text("context"),
    /* Ce que j'y ai fait, en une ou deux phrases : affiché sous la
       description, dans la vitrine. */
    contribution: text("contribution"),
    /* Une distinction (« 3e prix ANSUTEN ») : le sceau du projet phare. */
    award: text("award"),
    /* Les repères du projet phare, un par entrée, au format
       « Libellé : valeur » (« Utilisation : Des milliers de personnes »). */
    facts: text("facts").array().notNull().default([]),
    /* Capture de la version mobile, pour le téléphone du projet phare.
       Même règle que imageUrl : clé de stockage ou chemin /public. */
    imageMobileUrl: text("image_mobile_url"),

    /* Tags de stack, dans l'ordre voulu. */
    stack: text("stack").array().notNull().default([]),
    demoUrl: text("demo_url"),
    githubUrl: text("github_url"),
    position: integer("position").notNull().default(0),
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("projects_slug_idx").on(t.slug)],
);

/* ─── Compétences ───────────────────────────────────────────────────────
   `accent` stocke un nom de token (flag-red, flag-green, text, muted) et
   non un hexadécimal : la palette reste pilotée par globals.css. */
export const skillCategories = pgTable("skill_categories", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  accent: text("accent").notNull().default("text"),
  position: integer("position").notNull().default(0),
});

export const skillItems = pgTable("skill_items", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id")
    .notNull()
    .references(() => skillCategories.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  /* SLUG d'icône, pas un nom de composant ni un chemin d'image : la
     correspondance vit dans src/lib/tech-icons.ts. Un nom de composant en
     base deviendrait `undefined` à l'import si le registre changeait, et la
     page publique tomberait AU RENDU. Nullable : une compétence sans icône
     s'affiche simplement sans. */
  icon: text("icon"),
  position: integer("position").notNull().default(0),
});

export const skillCategoriesRelations = relations(skillCategories, ({ many }) => ({
  items: many(skillItems),
}));

export const skillItemsRelations = relations(skillItems, ({ one }) => ({
  category: one(skillCategories, {
    fields: [skillItems.categoryId],
    references: [skillCategories.id],
  }),
}));

/* ─── Parcours ──────────────────────────────────────────────────────────
   Le « journal de bord » du site : postes et formations, du plus récent au
   plus ancien (`position` croissante). Le numéro d'escale affiché n'est PAS
   stocké : il se déduit de l'ordre, sinon chaque ajout obligerait à
   renuméroter toutes les lignes à la main. */
export const experiences = pgTable("experiences", {
  id: serial("id").primaryKey(),
  /* Texte et non dates : « Nov. 2025 — aujourd'hui », « Mai — août 2022 ».
     Même raison que `projects.year` : une période se lit, elle ne se
     calcule pas, et deux colonnes de dates auraient imposé un format. */
  period: text("period").notNull(),
  title: text("title").notNull(),
  organization: text("organization").notNull(),
  /* Une phrase sur ce qui y a été fait. Facultative. */
  summary: text("summary"),
  /* `work` ou `education` : la couleur du repère sur le site (encre pour
     un poste, vert pour une formation). Un nom et non une couleur, comme
     `skillCategories.accent`. */
  kind: text("kind").notNull().default("work"),
  /* Le poste en cours : repère rouge et mention « en cours ». */
  current: boolean("current").notNull().default(false),
  position: integer("position").notNull().default(0),
});

/* ─── Réglages du site ──────────────────────────────────────────────────
   Ligne unique (id = 1). Colonnes typées plutôt qu'un magasin clé/valeur :
   les champs sont connus, autant garder la sécurité de typage de Drizzle. */
export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  heroRole: text("hero_role").notNull(),
  heroAvailable: boolean("hero_available").notNull().default(true),
  heroBio: text("hero_bio").notNull(),
  method: text("method"),
  /* Origine du compteur d'expérience du hero : la date de signature du
     premier contrat.

     `timestamp` et non `date` : le compteur descend jusqu'au centième de
     seconde, il lui faut l'HEURE. Une colonne `date` aurait forcé minuit et
     rendu les champs heures/minutes/secondes du hero purement décoratifs.

     Nullable, et sans valeur par défaut : tant que la date n'est pas saisie
     depuis l'admin, le bloc entier est masqué sur le site. Un défaut arbitraire
     aurait affiché une ancienneté fausse — le pire résultat possible pour ce
     chiffre-là. */
  experienceStartAt: timestamp("experience_start_at", { withTimezone: true }),
  email: text("email").notNull(),
  githubUrl: text("github_url"),
  linkedinUrl: text("linkedin_url"),
  cvUrl: text("cv_url"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type SkillCategory = typeof skillCategories.$inferSelect;
export type SkillItem = typeof skillItems.$inferSelect;
export type SiteSettings = typeof siteSettings.$inferSelect;
export type Experience = typeof experiences.$inferSelect;

/* ─── Open Source ───────────────────────────────────────────────────────
   La rubrique /open-source : les projets que je publie, et pour chacun sa
   documentation en français, page par page, en Markdown.

   La doc d'un projet vit en base pour être éditée depuis l'admin. Son
   contenu de départ vient des Markdown du dépôt du projet (script
   `npm run db:oss-import`), mais une fois importée, c'est la base qui fait
   foi : le site ne relit plus les fichiers. */
export const ossProjects = pgTable(
  "oss_projects",
  {
    id: serial("id").primaryKey(),
    /* Segment d'URL : /open-source/<slug>. */
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /* Une phrase : ce que c'est. */
    tagline: text("tagline").notNull(),
    /* Deux ou trois phrases pour la carte de la liste. */
    summary: text("summary"),
    /* Commande d'installation, affichée avec un bouton Copier. */
    install: text("install"),
    version: text("version"),
    license: text("license"),
    tags: text("tags").array().notNull().default([]),
    /* Dépôt GitHub : sert au bouton GitHub, au lien « Voir cette page sur
       GitHub » et à la résolution des liens relatifs de la doc. */
    repoUrl: text("repo_url"),
    repoBranch: text("repo_branch").notNull().default("main"),
    /* Lien du package (NuGet, npm…) et son libellé sur le bouton. */
    packageUrl: text("package_url"),
    packageLabel: text("package_label"),
    position: integer("position").notNull().default(0),
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("oss_projects_slug_idx").on(t.slug)],
);

export const ossDocPages = pgTable(
  "oss_doc_pages",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => ossProjects.id, { onDelete: "cascade" }),
    /* Intertitre de la navigation (« Démarrer », « Vertical Slice »…). Un
       texte et non une table : une section n'existe que par ses pages, et
       l'ordre des sections suit celui de leur première page. */
    section: text("section").notNull(),
    /* Chemin après /open-source/<projet>/, segments séparés par « / ».
       Vide = la page d'accueil de la doc. */
    slug: text("slug").notNull().default(""),
    /* Libellé court dans la navigation. */
    label: text("label").notNull(),
    /* Titre H1 de la page. Vide = le libellé. */
    title: text("title"),
    /* Le Markdown, sans son H1 (porté par `title`). */
    content: text("content").notNull().default(""),
    /* Chemin du fichier dans le dépôt du projet. Facultatif : il sert à
       résoudre les liens relatifs du Markdown comme GitHub le ferait, et au
       lien « Voir cette page sur GitHub ». */
    sourcePath: text("source_path"),
    position: integer("position").notNull().default(0),
    published: boolean("published").notNull().default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("oss_doc_pages_project_slug_idx").on(t.projectId, t.slug)],
);

export const ossProjectsRelations = relations(ossProjects, ({ many }) => ({
  pages: many(ossDocPages),
}));

export const ossDocPagesRelations = relations(ossDocPages, ({ one }) => ({
  project: one(ossProjects, {
    fields: [ossDocPages.projectId],
    references: [ossProjects.id],
  }),
}));

export type OssProject = typeof ossProjects.$inferSelect;
export type OssDocPage = typeof ossDocPages.$inferSelect;
