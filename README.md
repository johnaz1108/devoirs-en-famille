# Marelle — Les devoirs, case après case

Application d'aide aux devoirs (téléphone, tablette, ordinateur ; installable en PWA).

- `src/` : l'appli (Vite, JavaScript sans framework).
  - `tools.js` : les 11 outils, leurs prompts et les formats de réponse (sorties JSON structurées).
  - `player.js` : moteur des activités interactives (QCM, réponse courte, vrai/faux, dictée lue à voix haute, exercices sur papier).
  - `pages.js` : documents A4 et PDF.
  - `ai.js` : appels à Claude via le serveur (ou clé locale si aucun serveur n'est configuré).
  - `store.js` : données synchronisées (Supabase) avec copie locale.
- `supabase/` : schéma SQL et fonction `claude` (garde la clé API côté serveur ; gros documents en arrière-plan via l'API Batches).

## Développement

    npm install
    npm run dev

## Mise en ligne

`npm run build` produit `dist/`. Le déploiement GitHub Pages est automatique (`.github/workflows/pages.yml`).

## Ajouter un niveau

Les classes de la PS à la Terminale sont prévues (`CLASSES` dans `tools.js`) : ajoute un enfant dans Réglages, tous les outils s'adaptent à sa classe.
