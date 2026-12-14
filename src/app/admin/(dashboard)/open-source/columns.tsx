"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal } from "lucide-react";
import type { OssProjectListItem } from "@/lib/db/queries";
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

export type OssProjectRowActions = {
  onEdit: (project: OssProjectListItem) => void;
  onPages: (project: OssProjectListItem) => void;
  onDelete: (project: OssProjectListItem) => void;
  onMove: (project: OssProjectListItem, direction: "up" | "down") => void;
};

/* Pas de tri par colonne : l'ordre du tableau EST l'ordre de la liste sur le
   site, il se règle avec « Monter » / « Descendre ». */
export function buildColumns(actions: OssProjectRowActions): ColumnDef<OssProjectListItem>[] {
  return [
    {
      accessorKey: "name",
      header: "Projet",
      enableSorting: false,
      meta: { width: "50%" },
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col">
          <Link
            href={`/admin/open-source/${row.original.id}`}
            className="truncate text-sm font-medium hover:underline"
          >
            {row.original.name}
          </Link>
          <span className="truncate font-mono text-xs text-muted-foreground">
            /open-source/{row.original.slug}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "pageCount",
      header: "Pages",
      enableSorting: false,
      meta: { width: "14%", align: "right" as const },
      cell: ({ row }) => <span className="tabular-nums">{row.original.pageCount}</span>,
    },
    {
      id: "status",
      accessorFn: (row) => (row.published ? "published" : "draft"),
      header: "Statut",
      meta: { width: "26%" },
      cell: ({ row }) =>
        row.original.published ? (
          <Badge>Publié</Badge>
        ) : (
          <Badge variant="secondary">Brouillon</Badge>
        ),
      filterFn: (row, id, value) => row.getValue(id) === value,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      meta: { width: "10%", align: "right" as const },
      cell: ({ row, table }) => {
        const project = row.original;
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
                    aria-label={`Actions sur ${project.name}`}
                    className="cursor-pointer opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => actions.onPages(project)}>
                    Pages de documentation
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => actions.onEdit(project)}>
                    Modifier les informations
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={index === 0} onClick={() => actions.onMove(project, "up")}>
                    Monter
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={index === total - 1}
                    onClick={() => actions.onMove(project, "down")}
                  >
                    Descendre
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem variant="destructive" onClick={() => actions.onDelete(project)}>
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
