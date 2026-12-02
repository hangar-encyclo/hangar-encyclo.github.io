# Mettre Hangar en ligne

Le dossier `hangar-site` contient le site complet, prêt à publier. Il n'utilise ni cookie, ni service tiers, ni publicité.

Compte environ 30 minutes. Les deux comptes sont gratuits.

## 1. Le site sur GitHub Pages

1. Crée un compte sur https://github.com.
   - Ton pseudo apparaîtra dans l'adresse du site : choisis un pseudo neutre si tu veux rester anonyme.
   - Utilise une adresse e-mail qui permet de t'identifier. La loi (LCEN) demande que l'hébergeur puisse retrouver l'éditeur d'un site anonyme.
2. Clique sur **New repository**.
   - Nom : `hangar`.
   - Visibilité : **Public**.
   - Puis **Create repository**.
3. Sur la page du dépôt, clique sur **uploading an existing file**.
   - Glisse TOUT le contenu du dossier `hangar-site` (pas le dossier lui-même).
   - Puis **Commit changes**.
4. Va dans **Settings → Pages**.
   - Source : **Deploy from a branch**.
   - Branche : `main`, dossier `/ (root)`.
   - Puis **Save**.
5. Après 1 à 2 minutes, le site est en ligne à l'adresse `https://hangar-encyclo.github.io/`.

## 2. Le vote public sur Supabase

Tant que cette étape n'est pas faite, le site affiche « Le vote public ouvrira très bientôt ».

1. Crée un compte sur https://supabase.com, puis clique sur **New project**.
   - Nom : `hangar`.
   - Région : **West EU (Paris)**.
   - Note le mot de passe proposé.
2. Ouvre **SQL Editor → New query**.
   - Colle tout le contenu de `supabase.sql`.
   - Clique sur **Run**.
3. Va dans **Authentication → Sign In / Providers**.
   - Active **Allow anonymous sign-ins**.
   - Enregistre.
4. Va dans **Project Settings → API**.
   - Copie le **Project URL** et la clé **anon public**.
   - Cette clé est faite pour être publique : la base est protégée par ses règles d'accès.
5. Donne ces deux valeurs à Claude. Il mettra à jour la ligne `const SB={url:'',key:''};` de `index.html`.

## 3. Avant d'annoncer le site

- Donne à Claude l'adresse e-mail de contact du site. Elle est obligatoire dans les mentions légales, la confidentialité et les signalements.
- Pour que la fiche du mercredi se publie automatiquement sur GitHub, connecte GitHub à Claude : **claude.ai → Réglages → Connecteurs → GitHub**. Claude adaptera ensuite la tâche planifiée.
- Facultatif : un nom de domaine (par exemple `hangar-fiches.fr`, environ 10 € par an) peut être relié dans **Settings → Pages → Custom domain**.

## Modération

Pour retirer une demande de vote inappropriée, ouvre Supabase, puis **Table Editor → requests**, et supprime la ligne.
