"use client";

import { useState, useTransition } from "react";
import { PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { OssProjectListItem } from "@/lib/db/queries";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { buildColumns } from "./columns";
import OssProjectForm from "./OssProjectForm";
import { deleteOssProject, moveOssProject } from "./actions";

/* Calqué sur le Parcours : tableau, panneau latéral de création et
   d'édition, confirmation avant suppression. Les pages de doc d'un projet se
   gèrent sur sa propre page (/admin/open-source/<id>). */
export default function OssProjectsClient({
  projects,
}: {
  projects: OssProjectListItem[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<OssProjectListItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<OssProjectListItem | null>(null);
  const [isPending, startTransition] = useTransition();

  const columns = buildColumns({
    onEdit: (e) => setEditing(e),
    onPages: (e) => router.push(`/admin/open-source/${e.id}`),
    onDelete: (e) => setPendingDelete(e),
    onMove: (e, direction) => {
      const fd = new FormData();
      fd.set("id", String(e.id));
      fd.set("direction", direction);
      startTransition(async () => {
        await moveOssProject(fd);
        toast.success(`« ${e.name} » déplacé.`);
      });
    },
  });

  function confirmDelete() {
    const project = pendingDelete;
    if (!project) return;
    const fd = new FormData();
    fd.set("id", String(project.id));
    startTransition(async () => {
      await deleteOssProject(fd);
      toast.success(`« ${project.name} » supprimé.`);
    });
    setPendingDelete(null);
  }

  return (
    <>
      <Header
        title="Open Source"
        description="Rubrique Open Source du portfolio : les projets et leur documentation"
        actions={
          <Button
            size="sm"
            className="cursor-pointer gap-1.5"
            onClick={() => setCreating(true)}
            disabled={isPending}
          >
            <PlusIcon className="size-4" />
            Nouveau projet
          </Button>
        }
      />

      <div className="flex flex-1 flex-col gap-4 p-6 lg:p-8">
        <DataTable
          columns={columns}
          data={projects}
          searchColumnId="name"
          searchPlaceholder="Rechercher un projet…"
          countLabel="projet"
          facet={{
            columnId: "status",
            label: "Statut",
            options: [
              { value: "published", label: "Publiés" },
              { value: "draft", label: "Brouillons" },
            ],
          }}
          emptyTitle="Aucun projet"
          emptyDescription="Ajoutez un projet, ou lancez npm run db:oss-import pour importer la doc de Yatt.Templates."
        />

        {/* Création */}
        <Sheet open={creating} onOpenChange={setCreating}>
          <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-xl">
            <SheetHeader>
              <SheetTitle>Nouveau projet</SheetTitle>
              <SheetDescription>
                Il s&apos;ajoute en fin de liste. Ajoutez ensuite ses pages de
                documentation depuis sa page.
              </SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-8">
              <OssProjectForm onSaved={() => setCreating(false)} />
            </div>
          </SheetContent>
        </Sheet>

        {/* Édition */}
        <Sheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
          <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-xl">
            <SheetHeader>
              <SheetTitle>Modifier le projet</SheetTitle>
              <SheetDescription>{editing?.name}</SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-8">
              {/* `key` réinitialise les champs non contrôlés quand on passe
                  d'un projet à l'autre sans fermer le panneau. */}
              {editing ? (
                <OssProjectForm
                  key={editing.id}
                  project={editing}
                  onSaved={() => setEditing(null)}
                />
              ) : null}
            </div>
          </SheetContent>
        </Sheet>

        {/* Suppression */}
        <AlertDialog
          open={pendingDelete !== null}
          onOpenChange={(o) => !o && setPendingDelete(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Supprimer ce projet ?</AlertDialogTitle>
              <AlertDialogDescription>
                « {pendingDelete?.name} » et toutes ses pages de documentation
                seront définitivement supprimés. Cette action est irréversible.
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
