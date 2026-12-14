# Documentation des projets open source

Chaque dossier est la copie, **à l'identique**, des fichiers Markdown (français) du dépôt d'un projet, en gardant leurs chemins : c'est ce qui permet de résoudre leurs liens relatifs. Le registre qui les expose sur le site est `src/lib/open-source/projects.ts`.

| Dossier | Dépôt source | Commit copié |
| --- | --- | --- |
| `yatt-templates/` | [YattuX-Pro/dotnet-architecture-templates](https://github.com/YattuX-Pro/dotnet-architecture-templates) | `ea59b83` |

Mettre à jour : recopier les mêmes fichiers depuis le dépôt (`README.md`, `docs/*.md`, `templates/*/README.md`, `templates/*/docs/*.md`, sans les `docs/README.md` ni les dossiers `en/` et `adr/`), puis `npm run build`. Un fichier nouveau n'apparaît sur le site qu'une fois ajouté au registre.

Seule retouche locale : dans `templates/yatt-vsa/docs/adding-a-feature.md`, l'ancre vers la section Autorisation de `security.md` était périmée (`#autorisation--un-scope-par-permission`) ; elle pointe vers `#autorisation--une-politique-par-permission`. À corriger aussi dans le dépôt source.
