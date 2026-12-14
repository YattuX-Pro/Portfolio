import Link from "next/link";
import { pageHref, type OpenSourceProject } from "@/lib/open-source/projects";

/* Navigation de la documentation d'un projet, par sections.
   Desktop : colonne collante à gauche. Mobile : un <details> repliable en
   tête de page, qui fonctionne sans JavaScript. */
function Nav({ project, current }: { project: OpenSourceProject; current: string }) {
  return (
    <nav aria-label={`Documentation ${project.name}`}>
      {project.sections.map((section) => (
        <div key={section.title} className="mb-6 last:mb-0">
          <p className="meta mb-2">{section.title}</p>
          <ul className="border-l border-line">
            {section.pages.map((page) => {
              const key = page.slug.join("/");
              const active = key === current;
              return (
                <li key={key}>
                  <Link
                    href={pageHref(project, page.slug)}
                    aria-current={active ? "page" : undefined}
                    className={`-ml-px block border-l py-1.5 pl-4 text-[14px] leading-snug transition-colors duration-200 ${
                      active
                        ? "border-brand font-medium text-ink"
                        : "border-transparent text-ink-muted hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {page.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default function DocSidebar({
  project,
  current,
  currentLabel,
}: {
  project: OpenSourceProject;
  current: string;
  currentLabel: string;
}) {
  return (
    <>
      <details
        key={current}
        className="group mb-8 rounded-lg border border-line bg-surface lg:hidden"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-[15px] [&::-webkit-details-marker]:hidden">
          <span>
            <span className="meta mr-2">Docs</span>
            <span className="text-ink">{currentLabel}</span>
          </span>
          <span
            aria-hidden
            className="text-ink-muted transition-transform duration-200 group-open:rotate-180"
          >
            ▾
          </span>
        </summary>
        <div className="border-t border-line px-4 py-5">
          <Nav project={project} current={current} />
        </div>
      </details>

      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto overscroll-contain pb-6 pr-2">
          <Nav project={project} current={current} />
        </div>
      </aside>
    </>
  );
}
