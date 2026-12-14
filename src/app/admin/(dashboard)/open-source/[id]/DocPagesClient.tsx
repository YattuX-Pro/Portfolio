"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import type { OssDocPage } from "@/lib/db/schema";
import { pageHref, type DocProject } from "@/lib/open-source/projects";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import DataTable from "@/components/admin/DataTable";
import Header from "@/components/admin/Header";
import OssProjectForm from "../OssProjectForm";
import { deleteDocPage, moveDocPage } from "../actions";
import { buildPageColumns } from "./columns";
import DocPageForm from "./DocPageForm";

/* La documentation d'un projet : ses pages dans l'ordre de lecture, chacune
   éditable en Markdown dans un panneau large, avec aperçu. */
export default function DocPagesClient({ project }: { project: DocProject }) {
  const [editing, setEditing] = useState<OssDocPage | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingProject, setEditingProject] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<OssDocPage | null>(null);
  const [isPending, startTransition] = useTransition();

  const sections = Array.from(new Set(project.pages.map((p) => p.section)));

  const columns = buildPageColumns({
    onEdit: (p) => setEditing(p),
    onView: (p) => window.open(pageHref(project, p.slug), "_blank", "noopener"),
    onMove: (p, direction) => {
      const fd = new FormData();
      fd.set("id", String(p.id));
      fd.set("direction", direction);
      startTransition(async () => {
        await moveDocPage(fd);
        toast.success(`« ${p.label} » déplacée.`);
      });
    },
    onDelete: (p) => setPendingDelete(p),
  });

  function confirmDelete() {
    const page = pendingDelete;
    if (!page) return;
    const fd = new FormData();
    fd.set("id", String(page.id));
    startTransition(async () => {
      await deleteDocPage(fd);
      toast.success(`« ${page.label} » supprimée.`);
    });
    setPendingDelete(null);
  }

  return (
    <>
      <Header
        title={project.name}
        description={`Documentation · /open-source/${project.slug}${project.published ? "" : " · brouillon"}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer gap-1.5"
              nativeButton={false}
              render={<Link href="/admin/open-source" />}
            >
              <ArrowLeft className="size-4" />
              Projets
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer gap-1.5"
              nativeButton={false}
              render={<a href={pageHref(project, "")} target="_blank" rel="noopener noreferrer" />}
            >
              <ExternalLink className="size-4" />
              Voir
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="cursor-pointer"
              onClick={() => setEditingProject(true)}
            >
              Informations
            </Button>
            <Button
              size="sm"
              className="cursor-pointer gap-1.5"
              onClick={() => setCreating(true)}
              disabled={isPending}
            >
              <PlusIcon className="size-4" />
              Nouvelle page
            </Button>
          </div>
        }
      />

      <div className="flex flex-1 flex-col gap-4 p-6 lg:p-8">
        <DataTable
          columns={columns}
          data={project.pages}
          searchColumnId="label"
          searchPlaceholder="Rechercher une page…"
          countLabel="page"
          pageSize={50}
          facet={{
            columnId: "section",
            label: "Section",
            options: sections.map((s) => ({ value: s, label: s })),
          }}
          emptyTitle="Aucune page"
          emptyDescription="Ajoutez la page d'accueil de la doc (adresse vide) pour commencer."
        />

        <Sheet open={creating} onOpenChange={setCreating}>
          <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-3xl">
            <SheetHeader>
              <SheetTitle>Nouvelle page</SheetTitle>
              <SheetDescription>Elle s&apos;ajoute en fin de doc ; déplacez-la ensuite.</SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-8">
              <DocPageForm project={project} onSaved={() => setCreating(false)} />
            </div>
          </SheetContent>
        </Sheet>

        <Sheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
          <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-3xl">
            <SheetHeader>
              <SheetTitle>Modifier la page</SheetTitle>
              <SheetDescription>{editing?.label}</SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-8">
              {editing ? (
                <DocPageForm
                  key={editing.id}
                  project={project}
                  page={editing}
                  onSaved={() => setEditing(null)}
                />
              ) : null}
            </div>
          </SheetContent>
        </Sheet>

        <Sheet open={editingProject} onOpenChange={setEditingProject}>
          <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-xl">
            <SheetHeader>
              <SheetTitle>Informations du projet</SheetTitle>
              <SheetDescription>{project.name}</SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-8">
              <OssProjectForm project={project} onSaved={() => setEditingProject(false)} />
            </div>
          </SheetContent>
        </Sheet>

        <AlertDialog open={pendingDelete !== null} onOpenChange={(o) => !o && setPendingDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Supprimer cette page ?</AlertDialogTitle>
              <AlertDialogDescription>
                « {pendingDelete?.label} » sera définitivement retirée de la documentation. Cette
                action est irréversible.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDelete}>Supprimer</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  );
}
