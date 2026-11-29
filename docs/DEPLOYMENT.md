# Guide de déploiement (GitHub + Vercel)

## 1. Préparer le dépôt GitHub

1. Vérifiez que `.env.local` n’est **pas** suivi par Git (`git status`).
2. Créez un dépôt privé sur GitHub (ex. `maryem-portfolio`).
3. Liez le dépôt local et poussez la branche `main` :

```bash
git branch -M main
git add .
git commit -m "Initial production release of Maryem Portfolio"
git remote add origin https://github.com/<votre-compte>/maryem-portfolio.git
git push -u origin main
```

---

## 2. Déployer sur Vercel

1. Connectez-vous sur [Vercel](https://vercel.com) et cliquez sur **Add New… > Project**.
2. Importez le dépôt GitHub `maryem-portfolio`.
3. Vercel détecte automatiquement la configuration grâce à `vercel.json` :
   - **Framework Preset** : `Vite`
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`
4. Ajoutez les **Environment Variables** dans Vercel (pour *Production* et *Preview*) :
   - `VITE_SUPABASE_URL` = URL de votre projet Supabase de production
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = clé publishable de votre projet Supabase de production
   - `VITE_MAX_PDF_SIZE_MB` = `20`
5. Lancez le déploiement (**Deploy**).

---

## 3. Finaliser les URLs Supabase en production

Une fois votre domaine Vercel actif (ex. `https://maryem-portfolio.vercel.app`) :

1. Dans Supabase Dashboard > **Authentication > URL Configuration** :
   - Définissez **Site URL** sur `https://maryem-portfolio.vercel.app`.
   - Ajoutez `https://maryem-portfolio.vercel.app/reset-password` dans **Redirect URLs**.
2. Testez en production :
   - Connexion Maryem -> création, modification, remplacement PDF, aperçu, téléchargement, édition du profil, suppression.
   - Connexion Enseignant -> consultation du profil, navigation des projets, recherche, aperçu PDF, téléchargement PDF, absence totale d’actions d’administration.
   - Visiteur non connecté -> redirection systématique vers `/login`.
