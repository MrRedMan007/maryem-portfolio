# Maryem Portfolio

Application web académique privée dédiée à la présentation et à la gestion des projets universitaires de **Maryem** (spécialité **Management et Comptabilité**), avec un accès en lecture seule pour son enseignant.

## Stack technique

- **Frontend** : React 19, TypeScript (strict), Vite, Tailwind CSS, composants accessibles inspirés shadcn/ui (Radix UI), Lucide React, Sonner, Zod.
- **PDF** : `pdfjs-dist` (visionneuse multi-pages avec zoom intégrée) et `tus-js-client` (téléversement résumable avec barre de progression réelle jusqu’à 20 Mo).
- **Backend** : Supabase (Authentication, PostgreSQL, Row Level Security, Storage privé).
- **Déploiement** : GitHub + Vercel (`vercel.json` inclus avec en-têtes de sécurité et réécriture SPA).

## Sécurité

- Aucune inscription publique et aucun accès anonyme aux données privées.
- Table RBAC protégée `public.user_roles` (écriture bloquée pour `anon` et `authenticated`) + fonctions `SECURITY DEFINER` utilisées par toutes les politiques RLS PostgreSQL et Storage.
- Buckets strictement privés (`academic-projects` PDF uniquement, `profile-avatars` images uniquement). Aucune URL publique permanente n’est jamais générée.
- Validation côté client et backend des extensions, types MIME, tailles maximales et signatures binaires réelles (`%PDF-`, JPEG/PNG/WebP).
- Nettoyage sécurisé des fichiers lors du remplacement d’un PDF ou de la suppression d’un projet.

## Démarrage local

```bash
npm install
cp .env.example .env.local
# Renseignez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans .env.local
npm run dev
```

## Scripts disponibles

- `npm run dev` — Lance le serveur de développement Vite.
- `npm run typecheck` — Vérification TypeScript stricte (`tsc -b --noEmit`).
- `npm run lint` — Analyse statique ESLint.
- `npm run test` — Exécution des tests unitaires Vitest.
- `npm run build` — Compilation TypeScript + build de production Vite.

## Documentation

- Configuration Supabase, migrations SQL et provisioning des 2 comptes : [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md)
- Déploiement GitHub & Vercel : [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
