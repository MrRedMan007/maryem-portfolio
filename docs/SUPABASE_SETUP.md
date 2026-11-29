# Guide de configuration Supabase & Provisioning sécurisé

Ce guide décrit étape par étape la mise en service sécurisée du backend Supabase pour **Maryem Portfolio**.

---

## 1. Créer le projet Supabase

1. Rendez-vous sur [Supabase Dashboard](https://supabase.com/dashboard) et créez un nouveau projet (choisissez une région proche, ex. Europe Ouest).
2. Une fois le projet prêt, ouvrez **Project Settings > API** et récupérez :
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **Publishable key** (`VITE_SUPABASE_PUBLISHABLE_KEY`)
3. Copiez `.env.example` en `.env.local` à la racine du projet et renseignez ces deux valeurs :

```env
VITE_SUPABASE_URL=https://<votre-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<votre-cle-publishable>
VITE_MAX_PDF_SIZE_MB=20
```

> **Sécurité** : n’utilisez **jamais** la clé `service_role` ou secrète dans `.env.local`, dans le code frontend ou dans Vercel.

---

## 2. Désactiver les inscriptions publiques

L’application est strictement privée (2 utilisateurs uniquement) :

1. Dans Supabase Dashboard, allez dans **Authentication > Providers > Email** (ou **Authentication > Sign In / Providers**).
2. **Désactivez** l’option **Allow new users to sign up** (ou **Enable Sign Ups**).
3. Enregistrez les modifications.

---

## 3. Configurer les URLs de redirection (réinitialisation de mot de passe)

Dans **Authentication > URL Configuration** :

- **Site URL** : `https://<votre-domaine-vercel>` (ou `http://localhost:5173` en développement local)
- **Redirect URLs** : ajoutez :
  - `http://localhost:5173/reset-password`
  - `https://<votre-domaine-vercel>/reset-password`

---

## 4. Exécuter les migrations SQL

Ouvrez le **SQL Editor** de Supabase et exécutez dans l’ordre exact :

1. `supabase/migrations/202611280001_init_schema_and_rbac.sql`
   - Crée le type `public.app_role` (`admin`, `teacher`).
   - Crée la table protégée `public.user_roles` (écriture révoquée pour `anon` et `authenticated`).
   - Crée les fonctions `SECURITY DEFINER` (`get_my_role`, `is_admin`, `is_authorized_user`).
   - Crée les tables `public.profiles` et `public.projects` avec contraintes, index, triggers et politiques RLS strictes.
2. `supabase/migrations/202611280002_storage_buckets_and_rls.sql`
   - Crée les buckets privés `academic-projects` (PDF uniquement, 20 Mo max) et `profile-avatars` (images uniquement, 5 Mo max).
   - Applique les politiques RLS strictes sur `storage.objects` (validation par expression régulière UUID).

> **Modification éventuelle de la limite de 20 Mo** : si vous modifiez `VITE_MAX_PDF_SIZE_MB` au-delà de `20`, mettez également à jour la limite du bucket `academic-projects` (`UPDATE storage.buckets SET file_size_limit = <octets> WHERE id = 'academic-projects';`) ainsi que la contrainte `CHECK` sur `public.projects.file_size`.

---

## 5. Provisionner les 2 comptes initiaux de façon sécurisée

Aucun e-mail ni mot de passe n’est codé en dur dans le dépôt.

1. Dans Supabase Dashboard, ouvrez **Authentication > Users > Add user > Create new user**.
2. Créez le compte de **Maryem** avec sa vraie adresse e-mail et un mot de passe fort (cochez **Auto Confirm User**).
3. Créez le compte de l’**Enseignant** avec sa vraie adresse e-mail et un mot de passe fort (cochez **Auto Confirm User**).
4. Ouvrez le fichier `supabase/provisioning/provision_roles.sql`, copiez son contenu dans le **SQL Editor** de Supabase, remplacez `<EMAIL_REEL_DE_MARYEM>` et `<EMAIL_REEL_DE_L_ENSEIGNANT>` par les adresses créées aux étapes 2 et 3, puis exécutez-le.
5. **Ne commitez jamais** le fichier contenant les vraies adresses e-mail ou mots de passe.

---

## 6. Vérification rapide des politiques RLS

Après le provisioning, vous pouvez vérifier dans le SQL Editor que :
- `SELECT * FROM public.user_roles;` contient exactement 2 lignes (`admin` et `teacher`).
- Dans **Storage > Buckets**, `academic-projects` et `profile-avatars` sont bien marqués **Private** (`public = false`).
- Connecté en tant qu’enseignant dans l’application :
  - L’accès à `/admin/projects/new` redirige vers `/projects`.
  - Même en appelant directement l’API Supabase avec le token de l’enseignant, `INSERT`, `UPDATE`, `DELETE` sur `projects`, `profiles`, `user_roles` et `storage.objects` sont bloqués par PostgreSQL RLS.
