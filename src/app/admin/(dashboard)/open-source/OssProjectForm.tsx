"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import type { OssProject } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { createOssProject, updateOssProject, type ActionState } from "./actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Spinner data-icon="inline-start" /> : null}
      {pending ? "Enregistrement…" : label}
    </Button>
  );
}

/* Les informations d'un projet open source : sa carte dans la liste
   /open-source et l'en-tête de sa documentation. Les pages de doc se gèrent
   à part, depuis la page du projet. */
export default function OssProjectForm({
  project,
  onSaved,
}: {
  project?: OssProject;
  onSaved?: () => void;
}) {
  const editing = Boolean(project);
  const [state, formAction] = useActionState<ActionState, FormData>(
    editing ? updateOssProject : createOssProject,
    { error: null },
  );

  useEffect(() => {
    if (state.ok) {
      toast.success(editing ? "Projet mis à jour." : "Projet ajouté.");
      onSaved?.();
    }
  }, [state.ok, editing, onSaved]);

  return (
    <form action={formAction}>
      <FieldGroup>
        {editing ? <input type="hidden" name="id" value={project!.id} /> : null}

        <Field data-invalid={state.error ? true : undefined}>
          <FieldLabel htmlFor="name">Nom</FieldLabel>
          <Input id="name" name="name" required placeholder="Yatt.Templates" defaultValue={project?.name} />
        </Field>

        <Field>
          <FieldLabel htmlFor="slug">Adresse</FieldLabel>
          <Input id="slug" name="slug" required placeholder="yatt-templates" defaultValue={project?.slug} />
          <FieldDescription>
            La doc sera sur /open-source/<strong>adresse</strong>. Minuscules, chiffres et tirets.
            La changer casse les liens déjà partagés.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="tagline">Phrase de présentation</FieldLabel>
          <Textarea
            id="tagline"
            name="tagline"
            rows={2}
            required
            placeholder="Ce que c'est, en une phrase."
            defaultValue={project?.tagline}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="summary">Résumé</FieldLabel>
          <Textarea
            id="summary"
            name="summary"
            rows={3}
            placeholder="Deux ou trois phrases pour la carte de la liste."
            defaultValue={project?.summary ?? ""}
          />
          <FieldDescription>Facultatif.</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="install">Commande d&apos;installation</FieldLabel>
          <Input
            id="install"
            name="install"
            className="font-mono"
            placeholder="dotnet new install Yatt.Templates"
            defaultValue={project?.install ?? ""}
          />
          <FieldDescription>Affichée avec un bouton Copier. Facultative.</FieldDescription>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="version">Version</FieldLabel>
            <Input id="version" name="version" placeholder="1.0.0" defaultValue={project?.version ?? ""} />
          </Field>
          <Field>
            <FieldLabel htmlFor="license">Licence</FieldLabel>
            <Input id="license" name="license" placeholder="MIT" defaultValue={project?.license ?? ""} />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="tags">Technologies</FieldLabel>
          <Input
            id="tags"
            name="tags"
            placeholder=".NET 10, ASP.NET Core, PostgreSQL"
            defaultValue={project?.tags.join(", ") ?? ""}
          />
          <FieldDescription>Séparées par des virgules, dans l&apos;ordre d&apos;affichage.</FieldDescription>
        </Field>

        <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-4">
          <Field>
            <FieldLabel htmlFor="repoUrl">Dépôt GitHub</FieldLabel>
            <Input
              id="repoUrl"
              name="repoUrl"
              type="url"
              placeholder="https://github.com/…"
              defaultValue={project?.repoUrl ?? ""}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="repoBranch">Branche</FieldLabel>
            <Input
              id="repoBranch"
              name="repoBranch"
              placeholder="main"
              defaultValue={project?.repoBranch ?? "main"}
            />
          </Field>
        </div>
        <FieldDescription className="-mt-2">
          Sert au bouton GitHub et aux liens de la doc vers les fichiers du dépôt.
        </FieldDescription>

        <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-4">
          <Field>
            <FieldLabel htmlFor="packageUrl">Lien du package</FieldLabel>
            <Input
              id="packageUrl"
              name="packageUrl"
              type="url"
              placeholder="https://www.nuget.org/packages/…"
              defaultValue={project?.packageUrl ?? ""}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="packageLabel">Libellé</FieldLabel>
            <Input
              id="packageLabel"
              name="packageLabel"
              placeholder="NuGet"
              defaultValue={project?.packageLabel ?? ""}
            />
          </Field>
        </div>

        <Field orientation="horizontal">
          <Switch id="published" name="published" defaultChecked={project?.published ?? true} />
          <FieldLabel htmlFor="published">Publié sur le site</FieldLabel>
        </Field>

        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}

        <Submit label={editing ? "Enregistrer" : "Ajouter le projet"} />
      </FieldGroup>
    </form>
  );
}
