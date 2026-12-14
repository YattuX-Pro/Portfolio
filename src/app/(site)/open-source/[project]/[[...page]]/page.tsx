import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaGithub } from "react-icons/fa";
import { HiArrowLeft, HiArrowRight, HiArrowUpRight } from "react-icons/hi2";
import DocSidebar from "@/components/open-source/DocSidebar";
import DocToc from "@/components/open-source/DocToc";
import InstallCommand from "@/components/open-source/InstallCommand";
import Markdown from "@/components/open-source/Markdown";
import { getPublishedOssProject, getPublishedOssRoutes } from "@/lib/db/queries";
import { createLinkResolver, extractToc, sourceUrl } from "@/lib/open-source/docs";
import {
  findPage,
  metaLine,
  pageHref,
  pageTitle,
  readingOrder,
  sectionsOf,
  slugSegments,
} from "@/lib/open-source/projects";

/* Une page de documentation : /open-source/<projet>/<page…>, lue en base
   (admin « Open Source »).

   Les pages existantes sont générées au build ; une page ajoutée depuis
   l'admin est rendue à sa première visite, puis mise en cache. L'admin
   revalide la rubrique à chaque enregistrement ; les 5 minutes ne sont
   qu'un filet de sécurité, comme sur l'accueil. */

type Params = Promise<{ project: string; page?: string[] }>;

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  /* Une base sans les tables (migration pas encore passée) ne doit pas
     faire échouer tout le build : les pages seront rendues à la demande. */
  try {
    const routes = await getPublishedOssRoutes();
    return routes.map((r) => ({ project: r.project, page: r.page.split("/").filter(Boolean) }));
  } catch {
    return [];
  }
}

async function resolve(params: Params) {
  const { project: projectSlug, page: slug = [] } = await params;
  const project = await getPublishedOssProject(projectSlug);
  const page = project ? findPage(project, slug) : undefined;
  if (!project || !page) notFound();
  return { project, page };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { project, page } = await resolve(params);
  const isHome = page.slug === "";
  const title = pageTitle(page);
  return {
    title: isHome ? `${project.name} — Documentation en français` : `${title} — ${project.name}`,
    description: isHome
      ? project.tagline
      : `${title} : documentation de ${project.name}, en français.`,
  };
}

export default async function DocPage({ params }: { params: Params }) {
  const { project, page } = await resolve(params);
  const resolveLink = createLinkResolver(project, page);
  const toc = extractToc(page.content);
  const source = sourceUrl(project, page);

  const pages = readingOrder(project);
  const index = pages.indexOf(page);
  const prev = index > 0 ? pages[index - 1] : null;
  const next = index < pages.length - 1 ? pages[index + 1] : null;
  const section = sectionsOf(project).find((s) => s.pages.includes(page));
  const isHome = page.slug === "";

  return (
    <div className="grid grid-cols-1 gap-x-12 py-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:py-14 xl:grid-cols-[240px_minmax(0,1fr)_200px]">
      <DocSidebar project={project} current={page.slug} currentLabel={page.label} />

      <article className="min-w-0">
        <nav aria-label="Fil d'Ariane" className="meta flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href="/open-source" className="hover:text-brand transition-colors duration-200">
            Open Source
          </Link>
          <span aria-hidden className="text-line-strong">/</span>
          {isHome ? (
            <span className="text-brand">{project.name}</span>
          ) : (
            <>
              <Link
                href={pageHref(project, [])}
                className="hover:text-brand transition-colors duration-200"
              >
                {project.name}
              </Link>
              {section ? (
                <>
                  <span aria-hidden className="text-line-strong">/</span>
                  <span className="text-brand">{section.title}</span>
                </>
              ) : null}
            </>
          )}
        </nav>

        <h1
          className="mt-4 font-semibold leading-[1.08] tracking-[-0.03em] text-ink"
          style={{ fontSize: "clamp(28px, 5vw, 46px)" }}
        >
          {isHome ? project.name : pageTitle(page)}
        </h1>

        {isHome ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <p className="text-[17px] leading-[1.7] text-ink">{project.tagline}</p>
            {project.install ? (
              <InstallCommand command={project.install} className="mt-5" />
            ) : null}
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
              {metaLine(project) ? <p className="meta">{metaLine(project)}</p> : null}
              {project.repoUrl ? (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-ink transition-colors duration-200 hover:text-brand"
              >
                <FaGithub size={16} aria-hidden />
                GitHub
                <HiArrowUpRight size={13} aria-hidden className="opacity-50" />
              </a>
              ) : null}
              {project.packageUrl ? (
                <a
                  href={project.packageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-ink transition-colors duration-200 hover:text-brand"
                >
                  {project.packageLabel ?? "Package"}
                  <HiArrowUpRight size={13} aria-hidden className="opacity-50" />
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-8">
          <Markdown markdown={page.content} resolveLink={resolveLink} />
        </div>

        <div className="mt-14 border-t border-line pt-6">
          {source ? (
            <a
              href={source}
              target="_blank"
              rel="noopener noreferrer"
              className="meta inline-flex items-center gap-1.5 hover:text-brand transition-colors duration-200"
            >
              Voir cette page sur GitHub
              <HiArrowUpRight size={12} aria-hidden />
            </a>
          ) : null}

          <nav aria-label="Pages voisines" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {prev ? (
              <Link
                href={pageHref(project, slugSegments(prev))}
                className="group rounded-lg border border-line p-4 transition-colors duration-200 hover:border-line-strong"
              >
                <span className="meta inline-flex items-center gap-1.5">
                  <HiArrowLeft size={12} aria-hidden /> Précédent
                </span>
                <span className="mt-1 block text-[16px] font-medium text-ink group-hover:text-brand transition-colors duration-200">
                  {prev.label}
                </span>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {next ? (
              <Link
                href={pageHref(project, slugSegments(next))}
                className="group rounded-lg border border-line p-4 text-right transition-colors duration-200 hover:border-line-strong"
              >
                <span className="meta inline-flex items-center gap-1.5">
                  Suivant <HiArrowRight size={12} aria-hidden />
                </span>
                <span className="mt-1 block text-[16px] font-medium text-ink group-hover:text-brand transition-colors duration-200">
                  {next.label}
                </span>
              </Link>
            ) : null}
          </nav>
        </div>
      </article>

      <aside className="hidden xl:block">
        <div className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto pb-6">
          <DocToc toc={toc} />
        </div>
      </aside>
    </div>
  );
}
