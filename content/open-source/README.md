# Documentation des projets open source : source d'import

Le site lit la documentation **en base** (`oss_projects`, `oss_doc_pages`) et elle se modifie depuis l'admin, onglet « Open Source ». Ces fichiers ne servent qu'à l'import initial : `npm run db:oss-import` (voir `scripts/import-open-source.ts`, qui décrit les pages, leurs sections et leur ordre).

Chaque dossier est la copie, **à l'identique**, des fichiers Markdown (français) du dépôt d'un projet, en gardant leurs chemins : l'import enregistre ce chemin avec chaque page, et c'est lui qui permet de résoudre les liens relatifs.

| Dossier | Dépôt source | Commit copié |
| --- | --- | --- |
| `yatt-templates/` | [YattuX-Pro/dotnet-architecture-templates](https://github.com/YattuX-Pro/dotnet-architecture-templates) | `ea59b83` |

Un projet déjà en base est ignoré à l'import. `OSS_IMPORT_FORCE=1 npm run db:oss-import` remplace ses informations et toutes ses pages par ces fichiers : les modifications faites dans l'admin sont alors perdues.

Seule retouche locale : dans `templates/yatt-vsa/docs/adding-a-feature.md`, l'ancre vers la section Autorisation de `security.md` était périmée (`#autorisation--un-scope-par-permission`) ; elle pointe vers `#autorisation--une-politique-par-permission`. À corriger aussi dans le dépôt source.
