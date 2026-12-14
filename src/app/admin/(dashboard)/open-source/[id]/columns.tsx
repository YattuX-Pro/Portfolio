"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal } from "lucide-react";
import type { OssDocPage } from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type DocPageRowActions = {
  onEdit: (page: OssDocPage) => void;
  onView: (page: OssDocPage) => void;
  onDelete: (page: OssDocPage) => void;
  onMove: (page: OssDocPage, direction: "up" | "down") => void;
};

/* L'ordre du tableau est l'ordre de la doc : « Monter » / « Descendre ».
   Les sections suivent l'ordre de leur première page. */
export function buildPageColumns(actions: DocPageRowActions): ColumnDef<OssDocPage>[] {
  return [
    {
      accessorKey: "label",
      header: "Page",
      enableSorting: false,
      meta: { width: "44%" },
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => actions.onEdit(row.original)}
          className="flex min-w-0 cursor-pointer flex-col text-left"
        >
          <span className="truncate text-sm font-medium hover:underline">{row.original.label}</span>
          <span className="truncate font-mono text-xs text-muted-foreground">
            /{row.original.slug || "(accueil)"}
          </span>
        </button>
      ),
    },
    {
      id: "section",
      accessorFn: (row) => row.section,
      header: "Section",
      enableSorting: false,
      meta: { width: "30%" },
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.section}</span>,
      filterFn: (row, id, value) => row.getValue(id) === value,
    },
    {
      id: "status",
      header: "Statut",
      enableSorting: false,
      meta: { width: "16%", hideBelow: "sm" },
      cell: ({ row }) =>
        row.original.published ? <Badge>Publiée</Badge> : <Badge variant="secondary">Brouillon</Badge>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      meta: { width: "10%", align: "right" as const },
      cell: ({ row, table }) => {
        const page = row.original;
        const index = row.index;
        const total = table.getCoreRowModel().rows.length;
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions sur ${page.label}`}
                    className="cursor-pointer opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => actions.onEdit(page)}>Modifier</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => actions.onView(page)}>Voir sur le site</DropdownMenuItem>
                  <DropdownMenuItem disabled={index === 0} onClick={() => actions.onMove(page, "up")}>
                    Monter
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={index === total - 1}
                    onClick={() => actions.onMove(page, "down")}
                  >
                    Descendre
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem variant="destructive" onClick={() => actions.onDelete(page)}>
                    Supprimer
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];
}
