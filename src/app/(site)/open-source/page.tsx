import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FaGithub } from "react-icons/fa";
import { HiArrowRight, HiArrowUpRight } from "react-icons/hi2";
import Reveal from "@/components/Reveal";
import InstallCommand from "@/components/open-source/InstallCommand";
import { getPublishedOssProjects } from "@/lib/db/queries";
import { metaLine, pageHref } from "@/lib/open-source/projects";

export const metadata: Metadata = {
  title: "Open Source — Aboubacar Tidiane Yattara",
  description:
    "Mes projets open source .NET, chacun avec une documentation complète en français : installation, architecture, guides pas à pas.",
};

/* ── Open Source ──────────────────────────────────────────────────────────
   La liste des projets que je publie en open source. Chaque projet a sa
   documentation complète, en français : la doc .NET de qualité existe
   surtout en anglais, celle-ci est écrite pour les développeurs
   francophones. Les projets viennent de la base (admin « Open Source »). */

/* Même régime que l'accueil : statique, régénéré toutes les 5 minutes, et
   revalidé tout de suite à chaque enregistrement dans l'admin. */
export const revalidate = 300;

export default async function OpenSourcePage() {
  const projects = await getPublishedOssProjects();
  return (
    <div className="py-14 sm:py-20 lg:py-24">
      <header className="mb-14 grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
        <div className="md:col-span-8">
          <Reveal immediate>
            <p className="meta">
              <span className="text-brand">Open Source</span>
              <span aria-hidden className="mx-2 text-line-strong">
                /
              </span>
              Documentation en français
            </p>
          </Reveal>
          <Reveal immediate delay={0.06}>
            <h1
              className="mt-4 font-semibold leading-[1.05] tracking-[-0.03em] text-ink"
              style={{ fontSize: "clamp(30px, 6vw, 56px)" }}
            >
              Le butin se partage.
            </h1>
          </Reveal>
          <Reveal immediate delay={0.12}>
            <p className="mt-5 max-w-prose text-[18px] leading-[1.7] text-ink-muted">
              Les outils .NET que je publie en open source, chacun avec sa documentation complète :
              installation, architecture, guides pas à pas. La bonne documentation .NET existe
              surtout en anglais ; celle-ci est écrite en français, pour que chacun puisse
              apprendre et s&apos;en servir sans barrière de langue.
            </p>
          </Reveal>
        </div>
        <div className="flex md:col-span-4 md:justify-end">
          <Reveal immediate preset="in" delay={0.18}>
            <div
              className="w-[200px] max-w-full md:w-[300px]"
              style={{ rotate: "4deg", filter: "drop-shadow(0 18px 24px var(--shadow))" }}
            >
              <Image
                src="/pirate/coffre.png"
                alt=""
                width={640}
                height={426}
                sizes="(min-width: 768px) 300px, 200px"
                className="h-auto w-full"
                priority
              />
            </div>
          </Reveal>
        </div>
      </header>

      <ul className="grid grid-cols-1 gap-6">
        {projects.map((project) => {
          const meta = metaLine(project);
          return (
            <li key={project.slug}>
              <Reveal>
                <article className="rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:p-10">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {meta ? <p className="meta">{meta}</p> : null}
                    {project.pageCount > 0 ? (
                      <p className="meta">
                        {project.pageCount} page{project.pageCount > 1 ? "s" : ""} de documentation
                      </p>
                    ) : null}
                  </div>

                  <h2
                    className="mt-3 font-semibold tracking-[-0.03em] text-ink"
                    style={{ fontSize: "clamp(24px, 4vw, 36px)" }}
                  >
                    <Link
                      href={pageHref(project, [])}
                      className="hover:text-brand transition-colors duration-200"
                    >
                      {project.name}
                    </Link>
                  </h2>
                  <p className="mt-3 max-w-prose text-[18px] leading-[1.7] text-ink">
                    {project.tagline}
                  </p>
                  {project.summary ? (
                    <p className="mt-3 max-w-prose text-[16px] leading-[1.7] text-ink-muted">
                      {project.summary}
                    </p>
                  ) : null}

                  {project.tags.length > 0 ? (
                  <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies">
                    {project.tags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-full border border-line px-3 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                  ) : null}

                  {project.install ? (
                    <InstallCommand command={project.install} className="mt-6 max-w-xl" />
                  ) : null}

                  <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Link
                      href={pageHref(project, [])}
                      className="group inline-flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-on transition-colors duration-200 hover:bg-brand-hover"
                    >
                      Lire la documentation
                      <HiArrowRight
                        size={15}
                        aria-hidden
                        className="transition-transform duration-200 group-hover:translate-x-0.5"
                      />
                    </Link>
                    {project.repoUrl ? (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-ink transition-colors duration-200 hover:text-brand"
                      >
                        <FaGithub size={17} aria-hidden />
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
                </article>
              </Reveal>
            </li>
          );
        })}
      </ul>

      <p className="mt-10 max-w-prose text-[16px] leading-[1.7] text-ink-muted">
        {projects.length === 0
          ? "Les premiers projets arrivent bientôt."
          : "D'autres projets rejoindront cette page au fil de leur publication."}
      </p>
    </div>
  );
}
