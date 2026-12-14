/* Import de la documentation des projets open source dans la base.
   `npm run db:oss-import` (tsx --env-file=.env, comme les autres scripts).

   Source : les Markdown français du dépôt de chaque projet, copiés sous
   `content/open-source/<slug>/` avec leurs chemins (voir le README de ce
   dossier). Une fois importée, c'est la BASE qui fait foi : la doc s'édite
   depuis l'admin « Open Source », le site ne relit plus ces fichiers.

   Sans risque par défaut : un projet déjà en base est laissé tel quel, pour
   qu'un lancement par réflexe n'écrase jamais ce qui a été modifié depuis
   l'admin. OSS_IMPORT_FORCE=1 remplace ses informations et TOUTES ses pages
   par celles des fichiers.

   À lancer APRÈS la migration 0008 (tables oss_projects, oss_doc_pages). */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { db } from "../src/lib/db";
import { ossDocPages, ossProjects } from "../src/lib/db/schema";

type PageSeed = { section: string; slug: string; label: string; file: string };

type ProjectSeed = {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  install: string;
  version: string;
  license: string;
  tags: string[];
  repoUrl: string;
  repoBranch: string;
  packageUrl: string;
  packageLabel: string;
  pages: PageSeed[];
};

function templatePages(section: string, name: string, pages: [string, string][]): PageSeed[] {
  return [
    { section, slug: name, label: `Aperçu de ${name}`, file: `templates/${name}/README.md` },
    ...pages.map(([file, label]) => ({
      section,
      slug: `${name}/${file}`,
      label,
      file: `templates/${name}/docs/${file}.md`,
    })),
  ];
}

const PROJECTS: ProjectSeed[] = [
  {
    slug: "yatt-templates",
    name: "Yatt.Templates",
    tagline:
      "Des templates dotnet new prêts pour la production, pour démarrer un service .NET 10 dans l'architecture de votre choix.",
    summary:
      "Un package NuGet, trois architectures : Clean Architecture, Vertical Slice et monolithe modulaire. Chaque template génère une solution complète, testée (unitaires, architecture, intégration avec Testcontainers), dockerisée et livrée avec sa CI.",
    install: "dotnet new install Yatt.Templates",
    version: "1.0.0",
    license: "MIT",
    tags: [".NET 10", "ASP.NET Core", "EF Core", "PostgreSQL", "CQRS", "Testcontainers"],
    repoUrl: "https://github.com/YattuX-Pro/dotnet-architecture-templates",
    repoBranch: "main",
    packageUrl: "https://www.nuget.org/packages/Yatt.Templates",
    packageLabel: "NuGet",
    pages: [
      { section: "Démarrer", slug: "", label: "Présentation", file: "README.md" },
      {
        section: "Démarrer",
        slug: "choisir-une-architecture",
        label: "Choisir une architecture",
        file: "docs/choosing-an-architecture.md",
      },
      ...templatePages("Vertical Slice", "yatt-vsa", [
        ["getting-started", "Démarrage"],
        ["architecture", "Architecture"],
        ["adding-a-feature", "Ajouter une feature"],
        ["persistence", "Persistance"],
        ["security", "Sécurité"],
        ["observability", "Observabilité"],
        ["error-handling", "Gestion des erreurs"],
        ["testing", "Tests"],
        ["configuration", "Configuration"],
        ["conventions", "Conventions"],
      ]),
      ...templatePages("Clean Architecture", "yatt-clean", [
        ["getting-started", "Démarrage"],
        ["architecture", "Architecture"],
        ["mediator-and-pipeline", "Médiateur et pipeline"],
        ["adding-a-feature", "Ajouter une feature"],
        ["error-handling", "Gestion des erreurs"],
        ["authentication", "Authentification"],
        ["persistence", "Persistance"],
        ["testing", "Tests"],
        ["configuration", "Configuration"],
        ["conventions", "Conventions"],
      ]),
      ...templatePages("Monolithe modulaire", "yatt-modulith", [
        ["getting-started", "Démarrage"],
        ["architecture", "Architecture"],
        ["adding-a-feature", "Ajouter une feature"],
        ["persistence", "Persistance"],
        ["integration-events", "Événements entre modules"],
        ["security", "Sécurité"],
        ["observability", "Observabilité"],
        ["error-handling", "Gestion des erreurs"],
        ["testing", "Tests"],
        ["configuration", "Configuration"],
        ["conventions", "Conventions"],
      ]),
      {
        section: "Mainteneurs",
        slug: "packaging",
        label: "Packaging et publication",
        file: "docs/template-packaging.md",
      },
    ],
  },
];

const CONTENT_ROOT = path.join(process.cwd(), "content", "open-source");
const force = process.env.OSS_IMPORT_FORCE === "1";

/* Retire du Markdown ce que la mise en page du site porte déjà : le H1
   (il devient le titre de la page), la ligne « **Français** | [English] »
   et les badges. Le reste est gardé tel quel. */
function clean(raw: string): { title: string | null; content: string } {
  let title: string | null = null;
  let inFence = false;
  const kept: string[] = [];
  for (const line of raw.replace(/\r\n/g, "\n").split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (!inFence) {
      if (title === null && /^#\s+/.test(line)) {
        title = line.replace(/^#\s+/, "").replace(/[`*_]/g, "").trim();
        continue;
      }
      if (/^\*\*Français\*\*\s*\|/.test(line)) continue;
      if (/^\[!\[/.test(line)) continue;
    }
    kept.push(line);
  }
  return { title, content: kept.join("\n").replace(/^\s+/, "") };
}

async function main() {
  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(max(${ossProjects.position}), -1) + 1` })
    .from(ossProjects);
  let position = Number(next);

  for (const seed of PROJECTS) {
    const [existing] = await db
      .select({ id: ossProjects.id })
      .from(ossProjects)
      .where(eq(ossProjects.slug, seed.slug))
      .limit(1);

    if (existing && !force) {
      console.log(`· ${seed.name} : déjà en base, laissé tel quel (OSS_IMPORT_FORCE=1 pour le remplacer).`);
      continue;
    }

    const pages = await Promise.all(
      seed.pages.map(async (p, i) => {
        const raw = await readFile(path.join(CONTENT_ROOT, seed.slug, p.file), "utf8");
        const { title, content } = clean(raw);
        return {
          section: p.section,
          slug: p.slug,
          label: p.label,
          title,
          content,
          sourcePath: p.file,
          position: i,
        };
      }),
    );

    const { pages: _pages, ...info } = seed;
    void _pages;

    await db.transaction(async (tx) => {
      let projectId: number;
      if (existing) {
        projectId = existing.id;
        await tx
          .update(ossProjects)
          .set({ ...info, updatedAt: new Date() })
          .where(eq(ossProjects.id, projectId));
        await tx.delete(ossDocPages).where(eq(ossDocPages.projectId, projectId));
      } else {
        const [row] = await tx
          .insert(ossProjects)
          .values({ ...info, position: position++ })
          .returning({ id: ossProjects.id });
        projectId = row.id;
      }
      await tx.insert(ossDocPages).values(pages.map((p) => ({ ...p, projectId })));
    });

    console.log(`✓ ${seed.name} : ${pages.length} pages ${existing ? "remplacées" : "importées"}.`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
