/* ── Projets open source ──────────────────────────────────────────────────
   Le registre de la rubrique « Open Source ». Chaque projet a une page dans
   la liste (/open-source) et sa documentation complète, en français, sous
   /open-source/<slug>/…

   La documentation n'est PAS réécrite ici : ce sont les fichiers Markdown du
   dépôt du projet, copiés tels quels sous `content/open-source/<slug>/` en
   gardant leurs chemins. C'est ce qui permet de résoudre leurs liens
   relatifs : un lien vers un fichier qui a une page ici devient un lien
   interne, tout autre fichier (code, ADR en anglais…) pointe vers GitHub.

   Ajouter un projet : copier ses Markdown dans `content/open-source/<slug>/`,
   puis ajouter une entrée à `PROJECTS`. La liste, les routes, la navigation
   de la doc et le plan du site en découlent. */

export type DocPage = {
  /** Segment(s) d'URL après /open-source/<projet>. Vide = page d'accueil. */
  slug: string[];
  /** Libellé court dans la navigation de la doc. */
  label: string;
  /** Chemin du fichier Markdown, relatif à la racine du dépôt du projet. */
  file: string;
};

export type DocSection = {
  title: string;
  pages: DocPage[];
};

export type OpenSourceProject = {
  slug: string;
  name: string;
  /** Une phrase : ce que c'est. */
  tagline: string;
  /** Deux ou trois phrases pour la carte de la liste. */
  summary: string;
  /** Commande d'installation, affichée avec un bouton Copier. */
  install: string;
  version: string;
  license: string;
  tags: string[];
  repoUrl: string;
  /** Branche lue pour les liens « voir sur GitHub ». */
  repoBranch: string;
  packageUrl?: string;
  packageLabel?: string;
  sections: DocSection[];
  /** Fichiers sans page propre, rattachés à une page existante
      (les index de documentation, par exemple). Clé = chemin dans le dépôt. */
  aliases?: Record<string, string[]>;
};

/* Les pages d'un template suivent l'ordre de son propre index
   (`templates/<nom>/docs/README.md`), à l'exception du README du template,
   qui en devient l'aperçu. */
function templatePages(name: string, pages: [string, string][]): DocPage[] {
  return [
    { slug: [name], label: `Aperçu de ${name}`, file: `templates/${name}/README.md` },
    ...pages.map(([file, label]) => ({
      slug: [name, file],
      label,
      file: `templates/${name}/docs/${file}.md`,
    })),
  ];
}

export const PROJECTS: OpenSourceProject[] = [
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
    sections: [
      {
        title: "Démarrer",
        pages: [
          { slug: [], label: "Présentation", file: "README.md" },
          {
            slug: ["choisir-une-architecture"],
            label: "Choisir une architecture",
            file: "docs/choosing-an-architecture.md",
          },
        ],
      },
      {
        title: "Vertical Slice",
        pages: templatePages("yatt-vsa", [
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
      },
      {
        title: "Clean Architecture",
        pages: templatePages("yatt-clean", [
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
      },
      {
        title: "Monolithe modulaire",
        pages: templatePages("yatt-modulith", [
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
      },
      {
        title: "Mainteneurs",
        pages: [
          {
            slug: ["packaging"],
            label: "Packaging et publication",
            file: "docs/template-packaging.md",
          },
        ],
      },
    ],
    aliases: {
      "templates/yatt-vsa/docs/README.md": ["yatt-vsa"],
      "templates/yatt-clean/docs/README.md": ["yatt-clean"],
      "templates/yatt-modulith/docs/README.md": ["yatt-modulith"],
    },
  },
];

export function getProject(slug: string): OpenSourceProject | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

export function allPages(project: OpenSourceProject): DocPage[] {
  return project.sections.flatMap((s) => s.pages);
}

export function findPage(project: OpenSourceProject, slug: string[]): DocPage | undefined {
  const key = slug.join("/");
  return allPages(project).find((p) => p.slug.join("/") === key);
}

export function pageHref(project: OpenSourceProject, slug: string[]): string {
  return ["/open-source", project.slug, ...slug].join("/");
}
