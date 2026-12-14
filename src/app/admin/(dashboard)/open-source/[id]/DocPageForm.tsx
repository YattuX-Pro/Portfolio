"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import type { OssDocPage } from "@/lib/db/schema";
import type { DocProject } from "@/lib/open-source/projects";
import { createLinkResolver } from "@/lib/open-source/docs";
import MarkdownPreview from "@/components/open-source/MarkdownPreview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { createDocPage, updateDocPage, type ActionState } from "../actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Spinner data-icon="inline-start" /> : null}
      {pending ? "Enregistrement…" : label}
    </Button>
  );
}

/* Une page de documentation : où elle se range (section, adresse) et son
   contenu en Markdown, avec un aperçu rendu comme sur le site (sans la
   coloration du code, ajoutée au rendu public). */
export default function DocPageForm({
  project,
  page,
  onSaved,
}: {
  project: DocProject;
  page?: OssDocPage;
  onSaved?: () => void;
}) {
  const editing = Boolean(page);
  const [state, formAction] = useActionState<ActionState, FormData>(
    editing ? updateDocPage : createDocPage,
    { error: null },
  );
  const [content, setContent] = useState(page?.content ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [sourcePath, setSourcePath] = useState(page?.sourcePath ?? "");

  const sections = useMemo(
    () => Array.from(new Set(project.pages.map((p) => p.section))),
    [project.pages],
  );
  const resolveLink = useMemo(
    () => createLinkResolver(project, { sourcePath: sourcePath || null }),
    [project, sourcePath],
  );

  useEffect(() => {
    if (state.ok) {
      toast.success(editing ? "Page mise à jour." : "Page ajoutée.");
      onSaved?.();
    }
  }, [state.ok, editing, onSaved]);

  return (
    <form action={formAction}>
      <FieldGroup>
        {editing ? <input type="hidden" name="id" value={page!.id} /> : null}
        <input type="hidden" name="projectId" value={project.id} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={state.error ? true : undefined}>
            <FieldLabel htmlFor="section">Section</FieldLabel>
            <Input
              id="section"
              name="section"
              required
              list="doc-sections"
              placeholder="Démarrer"
              defaultValue={page?.section ?? sections[sections.length - 1] ?? ""}
            />
            <datalist id="doc-sections">
              {sections.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <FieldDescription>
              L&apos;intertitre de la navigation. Une nouvelle section se crée en tapant son nom.
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="label">Libellé</FieldLabel>
            <Input id="label" name="label" required placeholder="Démarrage" defaultValue={page?.label} />
            <FieldDescription>Le nom court dans la navigation.</FieldDescription>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="slug">Adresse</FieldLabel>
            <Input
              id="slug"
              name="slug"
              className="font-mono"
              placeholder="yatt-vsa/demarrage"
              defaultValue={page?.slug ?? ""}
            />
            <FieldDescription>
              Après /open-source/{project.slug}/. Vide = l&apos;accueil de la doc.
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="title">Titre de la page</FieldLabel>
            <Input id="title" name="title" placeholder="Le libellé, si vide" defaultValue={page?.title ?? ""} />
          </Field>
        </div>

        <Field>
          <div className="flex items-center justify-between gap-3">
            <FieldLabel htmlFor="content">Contenu (Markdown)</FieldLabel>
            <div role="tablist" aria-label="Mode" className="inline-flex rounded-md border p-0.5">
              {(["write", "preview"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={`cursor-pointer rounded px-3 py-1 text-xs transition-colors ${
                    tab === t ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t === "write" ? "Écrire" : "Aperçu"}
                </button>
              ))}
            </div>
          </div>
          {/* Le textarea reste dans le formulaire même en mode aperçu (caché),
              sinon son contenu ne partirait pas à l'enregistrement. */}
          <Textarea
            id="content"
            name="content"
            rows={22}
            spellCheck={false}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={"## Prérequis\n\nTexte en Markdown : titres, listes, tableaux, blocs de code, diagrammes ```mermaid."}
            className={`font-mono text-[13px] leading-relaxed ${tab === "write" ? "" : "hidden"}`}
          />
          {tab === "preview" ? (
            <div className="max-h-[60vh] overflow-y-auto rounded-md border bg-background p-5">
              {content.trim() ? (
                <MarkdownPreview markdown={content} resolveLink={resolveLink} />
              ) : (
                <p className="text-sm text-muted-foreground">Rien à afficher pour l&apos;instant.</p>
              )}
            </div>
          ) : (
            <FieldDescription>
              Le titre de la page est ajouté au-dessus : commencez par des titres ## (niveau 2).
            </FieldDescription>
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor="sourcePath">Fichier source dans le dépôt</FieldLabel>
          <Input
            id="sourcePath"
            name="sourcePath"
            className="font-mono"
            placeholder="templates/yatt-vsa/docs/getting-started.md"
            value={sourcePath}
            onChange={(e) => setSourcePath(e.target.value)}
          />
          <FieldDescription>
            Facultatif. Les liens relatifs du Markdown (../src/Program.cs) se résolvent depuis ce
            fichier : vers une page de la doc si elle existe, sinon vers GitHub.
          </FieldDescription>
        </Field>

        <Field orientation="horizontal">
          <Switch id="published" name="published" defaultChecked={page?.published ?? true} />
          <FieldLabel htmlFor="published">Publiée sur le site</FieldLabel>
        </Field>

        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}

        <Submit label={editing ? "Enregistrer" : "Ajouter la page"} />
      </FieldGroup>
    </form>
  );
}
